import React from 'react';

const GATEWAY_URL =
  import.meta.env.VITE_GATEWAY_URL ||
  import.meta.env.VITE_API_URL ||
  'http://localhost:5050';

const OAuthButtons = ({ labelPrefix = 'Continue with' }) => {
  const handleOAuthLogin = (provider) => {
    const frontendUrl = encodeURIComponent(window.location.origin);
    const gatewayUrl = encodeURIComponent(GATEWAY_URL);
    window.location.href = `${GATEWAY_URL}/api/auth/oauth/${provider}?frontend_url=${frontendUrl}&gateway_url=${gatewayUrl}`;
  };

  return (
    <div className="mt-3">
      <div className="d-flex align-items-center gap-2 my-3">
        <div className="flex-grow-1" style={{ height: '1px', backgroundColor: 'rgba(255,255,255,0.22)' }} />
        <span className="text-uppercase fw-semibold" style={{ color: '#cbd5e1', fontSize: '0.72rem', letterSpacing: '0.08em' }}>
          OR
        </span>
        <div className="flex-grow-1" style={{ height: '1px', backgroundColor: 'rgba(255,255,255,0.22)' }} />
      </div>

      <div className="d-flex flex-column flex-sm-row gap-2">
        <button
          type="button"
          onClick={() => handleOAuthLogin('google')}
          className="btn w-100 d-flex align-items-center justify-content-center gap-2 py-2"
          style={{
            backgroundColor: 'rgba(255,255,255,0.05)',
            border: '1px solid rgba(255,255,255,0.14)',
            color: '#ffffff',
            fontSize: '0.86rem',
            fontWeight: '600',
            borderRadius: '6px',
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24">
            <path
              fill="#EA4335"
              d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12S6.8 21.5 12 21.5c6.9 0 9.1-4.8 9.1-7.3 0-.5-.1-.9-.1-1.3H12z"
            />
          </svg>
          <span>{labelPrefix} Google</span>
        </button>

        <button
          type="button"
          onClick={() => handleOAuthLogin('github')}
          className="btn w-100 d-flex align-items-center justify-content-center gap-2 py-2"
          style={{
            backgroundColor: 'rgba(255,255,255,0.05)',
            border: '1px solid rgba(255,255,255,0.14)',
            color: '#ffffff',
            fontSize: '0.86rem',
            fontWeight: '600',
            borderRadius: '6px',
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
          </svg>
          <span>{labelPrefix} GitHub</span>
        </button>
      </div>
    </div>
  );
};

export default OAuthButtons;
