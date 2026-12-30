import React from 'react';
import { useSelector } from 'react-redux';
import { Navigate, useLocation } from 'react-router-dom';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, user, loading } = useSelector((state) => state.auth);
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

  const isManagerRoute = location.pathname.startsWith('/manager');
  if (user?.role === 'BRANCH_MANAGER' && !isManagerRoute) {
    return <Navigate to="/manager/workspace" replace />;
  }
  if (user?.role !== 'BRANCH_MANAGER' && isManagerRoute) {
    return <Navigate to="/workspace" replace />;
  }

  return children;
};

export default ProtectedRoute;
