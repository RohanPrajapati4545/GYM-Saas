import React from 'react';
import { useSelector } from 'react-redux';
import { Navigate, useLocation } from 'react-router-dom';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useSelector((state) => state.auth);
  const location = useLocation();

  if (loading) {
    return (
      <div className="auth-loading-screen">
        <div className="spinner-glow"></div>
        <p className="loading-text">Verifying authentication...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  // Seamless Workspace Access: If no plan is explicitly saved yet, auto-provision active trial so owner goes straight to workspace without flickering
  const hasPlan = Boolean(localStorage.getItem('gymSelectedPlan'));
  if (!hasPlan) {
    localStorage.setItem(
      'gymSelectedPlan',
      JSON.stringify({
        planName: '7 Days Free Trial',
        maxBranches: 5,
        maxMembers: 1500,
        billingCycle: 'TRIAL',
        price: 0,
        isTrial: true,
        activatedAt: new Date().toISOString(),
      })
    );
  }

  return children;
};

export default ProtectedRoute;
