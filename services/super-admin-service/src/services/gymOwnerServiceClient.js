const axios = require("axios");
const jwt = require("jsonwebtoken");

const getAdminServiceToken = () => {
  return jwt.sign(
    {
      userId: "super-admin-system",
      role: "SUPER_ADMIN",
      tenantId: null,
      branchId: null,
    },
    process.env.JWT_SECRET || "gym_saas_secret_key",
    { expiresIn: "1h" }
  );
};

const createClient = () => {
  const baseURL = process.env.GYM_OWNER_SERVICE_URL || "http://localhost:5003";
  const token = getAdminServiceToken();

  return axios.create({
    baseURL,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    timeout: 5000,
  });
};

const getOverview = async () => {
  try {
    const client = createClient();
    const res = await client.get("/api/owner/internal/overview");
    return res.data?.data || null;
  } catch (err) {
    return null;
  }
};

const getGyms = async (params = {}) => {
  try {
    const client = createClient();
    const res = await client.get("/api/owner/internal/gyms", { params });
    return res.data?.data || [];
  } catch (err) {
    return [];
  }
};

const getGymDetails = async (id) => {
  try {
    const client = createClient();
    const res = await client.get(`/api/owner/internal/gyms/${id}/details`);
    return res.data?.data || null;
  } catch (err) {
    return null;
  }
};

const getBranches = async (params = {}) => {
  try {
    const client = createClient();
    const res = await client.get("/api/owner/internal/branches", { params });
    return res.data?.data || [];
  } catch (err) {
    return [];
  }
};

const updateGymStatus = async (id, status) => {
  try {
    const client = createClient();
    const res = await client.patch(`/api/owner/internal/gyms/${id}/status`, { status });
    return res.data?.data || null;
  } catch (err) {
    return null;
  }
};

const updateBranchStatus = async (id, status) => {
  try {
    const client = createClient();
    const res = await client.patch(`/api/owner/internal/branches/${id}/status`, { status });
    return res.data?.data || null;
  } catch (err) {
    return null;
  }
};

module.exports = {
  getOverview,
  getGyms,
  getGymDetails,
  getBranches,
  updateGymStatus,
  updateBranchStatus,
};
