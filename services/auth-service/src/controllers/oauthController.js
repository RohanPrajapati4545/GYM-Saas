const crypto = require("crypto");
const User = require("../models/User");
const { generateToken } = require("./authController");

const decodeOAuthState = (stateParam) => {
  if (!stateParam) return null;
  try {
    return JSON.parse(Buffer.from(stateParam, "base64url").toString("utf8"));
  } catch {
    return null;
  }
};

const getFrontendUrl = (req) => {
  if (req?.query?.frontend_url) {
    try {
      return new URL(req.query.frontend_url).origin;
    } catch {
      // ignore invalid URL
    }
  }
  const decoded = decodeOAuthState(req?.query?.state);
  if (decoded?.frontendUrl) {
    try {
      return new URL(decoded.frontendUrl).origin;
    } catch {
      // ignore invalid state
    }
  }
  if (req?.headers?.referer) {
    try {
      return new URL(req.headers.referer).origin;
    } catch {
      // ignore invalid referer
    }
  }
  return process.env.FRONTEND_URL || "http://localhost:5174";
};

const getGatewayUrl = (req) => {
  if (process.env.GATEWAY_URL) {
    return process.env.GATEWAY_URL.replace(/\/+$/, "");
  }
  if (req?.query?.gateway_url) {
    try {
      return new URL(req.query.gateway_url).origin;
    } catch {
      // ignore invalid URL
    }
  }
  const decoded = decodeOAuthState(req?.query?.state);
  if (decoded?.gatewayUrl) {
    try {
      return new URL(decoded.gatewayUrl).origin;
    } catch {
      // ignore invalid state
    }
  }
  const forwardedHost = req?.get?.("x-forwarded-host");
  if (forwardedHost) {
    const proto = (req.get("x-forwarded-proto") || "https").split(",")[0].trim();
    return `${proto}://${forwardedHost.split(",")[0].trim()}`;
  }
  return "http://localhost:5050";
};

const encodeOAuthState = (frontendUrl, gatewayUrl) =>
  Buffer.from(
    JSON.stringify({
      nonce: crypto.randomBytes(12).toString("hex"),
      frontendUrl,
      gatewayUrl,
    })
  ).toString("base64url");

/**
 * Find or create a user from OAuth profile
 */
const findOrCreateOAuthUser = async ({ provider, oauthId, email, name, avatar }) => {
  const normalizedEmail = email.trim().toLowerCase();

  let user = await User.findOne({
    $or: [{ oauthId: String(oauthId), authProvider: provider }, { email: normalizedEmail }],
  });

  if (user) {
    // Link OAuth if user previously signed up locally with same email
    let updated = false;
    if (!user.oauthId) {
      user.oauthId = String(oauthId);
      updated = true;
    }
    if (!user.avatar && avatar) {
      user.avatar = avatar;
      updated = true;
    }
    if (updated) await user.save();
    return user;
  }

  user = new User({
    name: name || normalizedEmail.split("@")[0],
    email: normalizedEmail,
    authProvider: provider,
    oauthId: String(oauthId),
    avatar: avatar || "",
    role: "GYM_OWNER",
    branchId: null,
  });

  user.tenantId = user._id;
  await user.save();
  return user;
};

/**
 * GET /api/auth/oauth/providers
 * Tells the frontend which OAuth providers have client credentials configured
 */
const getOAuthProviders = (req, res) => {
  res.status(200).json({
    success: true,
    providers: {
      google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
      github: Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET),
    },
  });
};

/**
 * GET /api/auth/oauth/google
 * Redirects user to Google OAuth 2.0 Consent Screen
 */
const googleAuthRedirect = (req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const frontendUrl = getFrontendUrl(req);

  if (!clientId || !process.env.GOOGLE_CLIENT_SECRET) {
    return res.redirect(`${frontendUrl}/oauth-callback?error=oauth_not_configured&provider=Google`);
  }

  const gatewayUrl = getGatewayUrl(req);
  const redirectUri = `${gatewayUrl}/api/auth/oauth/google/callback`;
  const state = encodeOAuthState(frontendUrl, gatewayUrl);

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    access_type: "offline",
    prompt: "select_account",
    state,
  });

  return res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
};

/**
 * GET /api/auth/oauth/google/callback
 * Exchanges Google authorization code for access token, fetches profile, issues JWT
 */
const googleAuthCallback = async (req, res) => {
  const frontendUrl = getFrontendUrl(req);
  const { code, error } = req.query;

  if (error || !code) {
    return res.redirect(`${frontendUrl}/oauth-callback?error=${encodeURIComponent(error || "access_denied")}&provider=Google`);
  }

  try {
    const redirectUri = `${getGatewayUrl(req)}/api/auth/oauth/google/callback`;

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      throw new Error(tokenData.error_description || "Failed to obtain Google access token");
    }

    const profileRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const profile = await profileRes.json();

    if (!profile.email) {
      throw new Error("Google account did not return an email address");
    }

    const user = await findOrCreateOAuthUser({
      provider: "GOOGLE",
      oauthId: profile.id,
      email: profile.email,
      name: profile.name,
      avatar: profile.picture,
    });

    const jwtToken = generateToken(user);
    return res.redirect(`${frontendUrl}/oauth-callback?token=${encodeURIComponent(jwtToken)}&provider=Google`);
  } catch (err) {
    console.error("Google OAuth callback error:", err);
    return res.redirect(`${frontendUrl}/oauth-callback?error=${encodeURIComponent(err.message || "google_auth_failed")}&provider=Google`);
  }
};

/**
 * GET /api/auth/oauth/github
 * Redirects user to GitHub OAuth Consent Screen
 */
const githubAuthRedirect = (req, res) => {
  const clientId = process.env.GITHUB_CLIENT_ID;
  const frontendUrl = getFrontendUrl(req);

  if (!clientId || !process.env.GITHUB_CLIENT_SECRET) {
    return res.redirect(`${frontendUrl}/oauth-callback?error=oauth_not_configured&provider=GitHub`);
  }

  const gatewayUrl = getGatewayUrl(req);
  const redirectUri = `${gatewayUrl}/api/auth/oauth/github/callback`;
  const state = encodeOAuthState(frontendUrl, gatewayUrl);

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: "user:email",
    state,
  });

  return res.redirect(`https://github.com/login/oauth/authorize?${params.toString()}`);
};

/**
 * GET /api/auth/oauth/github/callback
 * Exchanges GitHub code for access token, fetches user + verified email, issues JWT
 */
const githubAuthCallback = async (req, res) => {
  const frontendUrl = getFrontendUrl(req);
  const { code, error } = req.query;

  if (error || !code) {
    return res.redirect(`${frontendUrl}/oauth-callback?error=${encodeURIComponent(error || "access_denied")}&provider=GitHub`);
  }

  try {
    const redirectUri = `${getGatewayUrl(req)}/api/auth/oauth/github/callback`;

    const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: redirectUri,
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      throw new Error(tokenData.error_description || "Failed to obtain GitHub access token");
    }

    const [profileRes, emailsRes] = await Promise.all([
      fetch("https://api.github.com/user", {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          "User-Agent": "GymSaaS-OAuth",
        },
      }),
      fetch("https://api.github.com/user/emails", {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          "User-Agent": "GymSaaS-OAuth",
        },
      }),
    ]);

    const profile = await profileRes.json();
    const emails = await emailsRes.json();

    let email = profile.email;
    if (!email && Array.isArray(emails)) {
      const primary = emails.find((e) => e.primary && e.verified) || emails.find((e) => e.verified) || emails[0];
      email = primary?.email;
    }

    if (!email) {
      throw new Error("GitHub account did not return a verified email address");
    }

    const user = await findOrCreateOAuthUser({
      provider: "GITHUB",
      oauthId: profile.id,
      email,
      name: profile.name || profile.login,
      avatar: profile.avatar_url,
    });

    const jwtToken = generateToken(user);
    return res.redirect(`${frontendUrl}/oauth-callback?token=${encodeURIComponent(jwtToken)}&provider=GitHub`);
  } catch (err) {
    console.error("GitHub OAuth callback error:", err);
    return res.redirect(`${frontendUrl}/oauth-callback?error=${encodeURIComponent(err.message || "github_auth_failed")}&provider=GitHub`);
  }
};

module.exports = {
  getOAuthProviders,
  googleAuthRedirect,
  googleAuthCallback,
  githubAuthRedirect,
  githubAuthCallback,
};
