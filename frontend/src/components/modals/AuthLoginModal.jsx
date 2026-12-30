import React, { useState, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { setCredentials } from '../../store/slices/authSlice';
import api from '../../services/api';
import gymOwnerApi from '../../services/gymOwnerApi';
import {
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  Loader2,
  X,
} from 'lucide-react';
import OAuthButtons from '../OAuthButtons';

const AuthLoginModal = ({ isOpen, onClose, onSwitchToRegister }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Prevent background scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { email, password } = formData;

    if (!email.trim()) {
      setError('Email address is required');
      return;
    }
    if (!password) {
      setError('Password is required');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      let token = null;
      let user = null;

      try {
        const loginResponse = await api.post('/api/auth/login', {
          email: email.trim().toLowerCase(),
          password,
        });
        token = loginResponse.data.token;
        user = loginResponse.data.user;
      } catch (ownerLoginErr) {
        try {
          // Fallback 1: Check if credentials belong to a Branch Manager
          const managerRes = await gymOwnerApi.post('/api/owner/manager-auth/login', {
            email: email.trim().toLowerCase(),
            password,
          });
          token = managerRes.data.token;
          user = managerRes.data.user;
        } catch (managerLoginErr) {
          // Fallback 2: Check if credentials belong to a Trainer
          const trainerRes = await gymOwnerApi.post('/api/owner/trainer-auth/login', {
            email: email.trim().toLowerCase(),
            password,
          });
          token = trainerRes.data.token;
          user = trainerRes.data.user;
        }
      }

      localStorage.removeItem('isFirstTimeRegistration');
      localStorage.setItem('token', token);
      dispatch(setCredentials({ user, token }));

      if (user?.role === 'BRANCH_MANAGER') {
        onClose();
        navigate('/manager/workspace', { replace: true });
        return;
      }
      if (user?.role === 'TRAINER') {
        onClose();
        navigate('/trainer/workspace', { replace: true });
        return;
      }

      // Ensure active plan exists in localStorage immediately (zero delay) for Gym Owner
      if (!localStorage.getItem('gymSelectedPlan')) {
        localStorage.setItem(
          'gymSelectedPlan',
          JSON.stringify({
            planName: 'Starter Plan',
            maxBranches: 1,
            maxMembers: 500,
            billingCycle: 'MONTHLY',
            price: 0,
            activatedAt: new Date().toISOString(),
          })
        );
      }

      // Background profile sync (non-blocking)
      gymOwnerApi
        .get('/api/owner/gym/profile')
        .then((gymRes) => {
          if (gymRes.data?.data?.planName) {
            const p = gymRes.data.data;
            localStorage.setItem(
              'gymSelectedPlan',
              JSON.stringify({
                planName: p.planName,
                maxBranches: p.maxBranches || 1,
                maxMembers: p.maxMembers || 500,
                billingCycle: p.billingCycle || 'MONTHLY',
                price: p.planPrice || 0,
                activatedAt: p.planStartDate || p.createdAt || new Date().toISOString(),
              })
            );
          }
        })
        .catch(() => { });

      onClose();
      navigate('/workspace', { replace: true });
    } catch (err) {
      const errorMessage =
        err.response?.data?.message || 'Invalid email or password. Please try again.';
      setError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-modal-backdrop" onClick={onClose}>
      <div
        className="auth-modal-window position-relative p-4 p-sm-4"
        style={{
          maxWidth: '430px',
          width: '100%',
          maxHeight: '92vh',
          overflowY: 'auto',
          backgroundColor: '#000000',
          border: 'none',
          borderRadius: '18px',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close (Cut) Button - White */}
        <button
          type="button"
          onClick={onClose}
          className="btn p-1 position-absolute top-0 end-0 m-3 rounded-circle d-flex align-items-center justify-content-center"
          style={{
            width: '32px',
            height: '32px',
            backgroundColor: 'rgba(255, 255, 255, 0.12)',
            color: '#ffffff',
            border: 'none',
          }}
          aria-label="Close"
        >
          <X size={18} color="#ffffff" />
        </button>

        {/* Header */}
        <div className="d-flex align-items-center gap-3 mb-4">
          <div
            className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
            style={{
              width: '44px',
              height: '44px',
              background: 'rgba(255, 42, 42, 0.14)',
              border: '1px solid rgba(255, 42, 42, 0.35)',
            }}
          >
            <Lock size={20} color="#ff2a2a" />
          </div>
          <div>
            <h4 className="fw-bold m-0" style={{ color: '#ffffff', fontSize: '1.25rem' }}>
              Portal Login
            </h4>
            <p className="m-0 mt-1" style={{ color: '#ffffff', opacity: 0.85, fontSize: '0.82rem' }}>
              Ro-Fitness Gym Owner Workspace
            </p>
          </div>
        </div>

        {error && (
          <div
            className="alert alert-danger py-2 px-3 mb-3 d-flex align-items-center gap-2"
            role="alert"
            style={{ fontSize: '0.82rem' }}
          >
            <AlertCircle size={16} className="flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {/* Email */}
          <div className="mb-3">
            <label className="small fw-semibold d-block mb-1" style={{ color: '#ffffff', fontSize: '0.82rem' }}>
              Email Address
            </label>
            <div
              className="d-flex align-items-center rounded px-3 py-2"
              style={{
                background: '#000000',
                border: '1px solid rgba(255, 255, 255, 0.18)',
                transition: 'border-color 0.2s',
              }}
            >
              <input
                id="login-modal-email"
                type="email"
                name="email"
                className="bg-transparent border-0 text-white w-100"
                style={{ outline: 'none', fontSize: '0.9rem' }}
                placeholder="owner@gymsaas.com"
                value={formData.email}
                onChange={handleChange}
                autoComplete="email"
                disabled={isSubmitting}
                required
              />
            </div>
          </div>

          {/* Password */}
          <div className="mb-4">
            <label className="small fw-semibold d-block mb-1" style={{ color: '#ffffff', fontSize: '0.82rem' }}>
              Password
            </label>
            <div
              className="d-flex align-items-center flex-nowrap rounded px-3 py-2"
              style={{
                background: '#000000',
                border: '1px solid rgba(255, 255, 255, 0.22)',
              }}
            >
              <input
                id="login-modal-password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                className="bg-transparent border-0 text-white flex-grow-1"
                style={{ outline: 'none', fontSize: '0.9rem', minWidth: 0 }}
                placeholder="••••••••"
                value={formData.password}
                onChange={handleChange}
                autoComplete="current-password"
                disabled={isSubmitting}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="btn p-0 border-0 ms-2 flex-shrink-0"
                style={{ color: '#ffffff', opacity: 0.9 }}
                tabIndex="-1"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="btn-red w-100 py-2 d-flex align-items-center justify-content-center gap-2 rounded"
            style={{ fontWeight: '600', fontSize: '0.92rem' }}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="animate-spin" size={16} />
                <span>Signing In...</span>
              </>
            ) : (
              <>
                <span>Sign In</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        <OAuthButtons labelPrefix="Sign in with" />

        <div className="text-center mt-3 pt-3 border-top border-dark">
          <p className="m-0" style={{ color: '#cbd5e1', fontSize: '0.82rem' }}>
            New gym owner?{' '}
            <button
              type="button"
              onClick={() => {
                if (onSwitchToRegister) {
                  onSwitchToRegister();
                } else {
                  onClose();
                  navigate('/register');
                }
              }}
              className="btn btn-link p-0 text-danger fw-semibold text-decoration-none"
              style={{ fontSize: '0.82rem' }}
            >
              Register Facility
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

export default AuthLoginModal;
