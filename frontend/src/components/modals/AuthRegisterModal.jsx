import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { setCredentials, setUser } from '../../store/slices/authSlice';
import api from '../../services/api';
import gymOwnerApi from '../../services/gymOwnerApi';
import adminApi from '../../services/adminApi';
import {
  Lock,
  Mail,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Sparkles,
  Dumbbell,
  Building2,
  Phone,
  MapPin,
  X,
  CreditCard,
  Check,
} from 'lucide-react';
import Swal from 'sweetalert2';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const DEFAULT_PLANS = [
  {
    id: 'FREE_TRIAL',
    name: '7 Days Free Trial',
    tagline: '7 DAYS FREE TRIAL',
    description: 'Instant access to all 65+ admin modules with ₹0 payment. Valid for 7 Days.',
    monthlyPrice: 0,
    yearlyPrice: 0,
    price: 0,
    duration: 7,
    trialDays: 7,
    isTrial: true,
    planType: 'TRIAL',
    billingCycle: 'TRIAL',
    maxBranches: 1,
    maxMembers: 500,
    features: [
      'All 65+ Modules Active',
      'Valid for 7 Days Full Access',
      'Member Attendance & Biometrics',
      'WhatsApp Automated Invoicing',
      'Digital QR Passes',
      'No Credit Card Required',
    ],
    buttonText: 'Start 7 Days Free Trial',
    isPopular: true,
  },
  {
    id: 'STARTER',
    name: 'Starter Gym Plan',
    tagline: 'SINGLE BOUTIQUE CLUB',
    description: 'Perfect for standalone gym clubs and single-owner studios.',
    monthlyPrice: 1999,
    yearlyPrice: 1599,
    price: 1999,
    duration: 30,
    trialDays: 0,
    isTrial: false,
    planType: 'SUBSCRIPTION',
    billingCycle: 'MONTHLY',
    maxBranches: 1,
    maxMembers: 300,
    features: [
      '1 Gym Location Branch',
      'Up to 300 Active Members',
      'WhatsApp Invoicing & Reminders',
      'Branded Member QR Pass Web App',
      'Standard POS Desk Billing',
    ],
    buttonText: 'Select Starter Plan',
    isPopular: false,
  },
  {
    id: 'GROWTH_PRO',
    name: 'Growth Pro Plan',
    tagline: 'MULTI-BRANCH & BIOMETRICS',
    description: 'Our #1 plan for growing gyms with turnstile gates & multi-branch roaming.',
    monthlyPrice: 4999,
    yearlyPrice: 3999,
    price: 4999,
    duration: 30,
    trialDays: 0,
    isTrial: false,
    planType: 'SUBSCRIPTION',
    billingCycle: 'MONTHLY',
    maxBranches: 5,
    maxMembers: 1500,
    features: [
      'Up to 5 Gym Branches',
      'Up to 1,500 Active Members',
      'Biometric & RFID Turnstile Gate Cloud Sync',
      'Automated Expired Member Gate Lockout',
      'Coach & Trainer PT Commission Engine',
      'Multi-Branch Consolidated P&L Analytics',
    ],
    buttonText: 'Select Growth Pro',
    isPopular: false,
  },
];

const normalizeModalPlan = (p, idx) => {
  const isTrial =
    Boolean(p.isTrial) ||
    p.planType === 'TRIAL' ||
    (p.name && p.name.toLowerCase().includes('trial')) ||
    p.price === 0 ||
    p.id === 'FREE_TRIAL';

  const isFeatured =
    p.isPopular ||
    p.isFeatured ||
    isTrial ||
    p.name?.toLowerCase().includes('growth');

  const monthlyPrice = isTrial ? 0 : (Number(p.monthlyPrice || p.price) || 1999);
  const isLongDuration = (p.durationDays && p.durationDays >= 365) || p.type === 'ANNUAL';
  const yearlyPrice = isTrial ? 0 : (Number(p.yearlyPrice) || (isLongDuration ? monthlyPrice : Math.round(monthlyPrice * 0.8)));

  const features = Array.isArray(p.features)
    ? p.features
    : typeof p.features === 'string'
    ? p.features.split(',').map((s) => s.trim()).filter(Boolean)
    : ['Full Gym Floor Access', 'Locker Room & Shower', 'Branded Member App'];

  return {
    id: p._id || p.id || `plan_${idx}`,
    name: p.name || (isTrial ? '7 Days Free Trial' : 'Standard Gym'),
    tagline:
      p.tagline ||
      (isTrial
        ? '7 DAYS FREE TRIAL'
        : p.type
        ? `${p.type} TIER`
        : isFeatured
        ? 'MULTI-BRANCH & BIOMETRIC GATE'
        : 'SINGLE BOUTIQUE CLUB'),
    description: p.description || (isTrial ? 'Instant access to all modules with ₹0 payment.' : 'All-in-one gym management & attendance solution.'),
    monthlyPrice,
    yearlyPrice,
    price: monthlyPrice,
    duration: p.duration || (isTrial ? 7 : 30),
    trialDays: p.trialDays || (isTrial ? 7 : 0),
    isTrial,
    planType: p.planType || (isTrial ? 'TRIAL' : 'SUBSCRIPTION'),
    billingCycle: p.billingCycle || (isTrial ? 'TRIAL' : 'MONTHLY'),
    maxBranches: p.maxBranches !== undefined ? p.maxBranches : (isTrial ? 1 : 5),
    maxMembers: p.maxMembers !== undefined ? p.maxMembers : (isTrial ? 500 : 1500),
    features,
    buttonText: p.buttonText || (isTrial ? 'Start 7 Days Free Trial' : `Select ${p.name || 'Plan'}`),
    isPopular: isFeatured,
  };
};

const getStoredAdminPlans = () => {
  try {
    const adminPlans = localStorage.getItem('admin_plans') || localStorage.getItem('admin_custom_plans');
    if (adminPlans) {
      const parsed = JSON.parse(adminPlans);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed.filter((p) => p.isActive !== false);
    }
  } catch (e) {
    console.error('Error reading stored admin plans:', e);
  }
  return [];
};

const AuthRegisterModal = ({ isOpen, onClose, onSwitchToLogin, preselectedPlan = null }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { settings } = useSelector((state) => state.settings || {});
  const { user } = useSelector((state) => state.auth || {});

  const [currentStep, setCurrentStep] = useState('REGISTER'); // 'REGISTER' | 'SELECT_PLAN'
  const [billingCycle, setBillingCycle] = useState('monthly');
  const [activatingPlanId, setActivatingPlanId] = useState(null);
  const [selectedPlanId, setSelectedPlanId] = useState(() => {
    if (preselectedPlan?.id || preselectedPlan?._id) return preselectedPlan.id || preselectedPlan._id;
    return 'FREE_TRIAL';
  });

  useEffect(() => {
    if (preselectedPlan?.id || preselectedPlan?._id) {
      setSelectedPlanId(preselectedPlan.id || preselectedPlan._id);
    }
  }, [preselectedPlan]);

  const [plansList, setPlansList] = useState(() => {
    const stored = getStoredAdminPlans();
    if (stored.length > 0) {
      return stored.map((p, idx) => normalizeModalPlan(p, idx));
    }
    return DEFAULT_PLANS;
  });

  useEffect(() => {
    const handlePlansUpdated = () => {
      const stored = getStoredAdminPlans();
      if (stored.length > 0) {
        setPlansList(stored.map((p, idx) => normalizeModalPlan(p, idx)));
      }
    };

    const fetchPlans = async () => {
      let active = null;
      try {
        const res = await adminApi.get('/api/public/plans');
        if (res.data?.data && Array.isArray(res.data.data)) {
          active = res.data.data.filter((p) => p.isActive !== false);
        }
      } catch (pubErr) {
        try {
          const admRes = await adminApi.get('/api/admin/plans');
          if (admRes.data?.data && Array.isArray(admRes.data.data)) {
            active = admRes.data.data.filter((p) => p.isActive !== false);
          }
        } catch (admErr) {}
      }

      if (active && active.length > 0) {
        setPlansList(active.map((p, idx) => normalizeModalPlan(p, idx)));
        try {
          localStorage.setItem('admin_plans', JSON.stringify(active));
          localStorage.setItem('admin_custom_plans', JSON.stringify(active));
        } catch (e) {}
      } else {
        handlePlansUpdated();
      }
    };

    fetchPlans();

    let bc = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        bc = new BroadcastChannel('superadmin_plans_channel');
        bc.onmessage = (event) => {
          if (event.data?.plans && Array.isArray(event.data.plans)) {
            const activePlans = event.data.plans.filter((p) => p.isActive !== false);
            setPlansList(activePlans.map((p, idx) => normalizeModalPlan(p, idx)));
          } else {
            handlePlansUpdated();
          }
        };
      } catch (e) {}
    }

    window.addEventListener('storage', handlePlansUpdated);
    window.addEventListener('adminPlansUpdated', handlePlansUpdated);
    window.addEventListener('focus', fetchPlans);

    return () => {
      if (bc) bc.close();
      window.removeEventListener('storage', handlePlansUpdated);
      window.removeEventListener('adminPlansUpdated', handlePlansUpdated);
      window.removeEventListener('focus', fetchPlans);
    };
  }, []);

  const [formData, setFormData] = useState({
    // Basic Account Details
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    // Gym Details
    gymName: '',
    gymPhone: '',
    gymEmail: '',
    gymAddress: '',
    city: '',
    state: '',
    pincode: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset step when modal opens
  useEffect(() => {
    if (isOpen) {
      setCurrentStep('REGISTER');
      setError('');
    }
  }, [isOpen]);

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

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    const {
      name,
      email,
      phone,
      password,
      confirmPassword,
      gymName,
      gymPhone,
      gymEmail,
      gymAddress,
      city,
      state,
      pincode,
    } = formData;

    // Validation
    if (!name.trim()) {
      setError('Owner Full Name is required');
      return;
    }
    if (!email.trim()) {
      setError('Owner Email address is required');
      return;
    }
    if (!EMAIL_REGEX.test(email.trim().toLowerCase())) {
      setError('Please provide a valid account email format');
      return;
    }
    if (!phone.trim()) {
      setError('Owner Mobile Number is required');
      return;
    }
    if (!password) {
      setError('Password is required');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (!gymName.trim()) {
      setError('Gym Name is required');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      // 1. Create User Account in Auth Service
      let token = null;
      let user = null;

      try {
        const response = await api.post('/api/auth/register', {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          phone: phone.trim(),
        });
        token = response.data?.token;
        user = response.data?.user;
      } catch (regErr) {
        // If email was already registered, attempt auto-login with same password
        const isEmailTaken =
          regErr.response?.status === 409 ||
          regErr.response?.data?.message?.toLowerCase().includes('already registered') ||
          regErr.response?.data?.message?.toLowerCase().includes('already exists');

        if (isEmailTaken) {
          try {
            const loginRes = await api.post('/api/auth/login', {
              email: email.trim().toLowerCase(),
              password,
            });
            token = loginRes.data?.token;
            user = loginRes.data?.user;
          } catch (loginErr) {
            throw new Error('This email is already registered. Please click "Sign In" below or use another email.');
          }
        } else {
          throw new Error(regErr.response?.data?.message || 'Registration failed. Please check your credentials.');
        }
      }

      if (token) {
        localStorage.setItem('token', token);
        localStorage.removeItem('gymSelectedPlan');
        dispatch(setCredentials({ user, token }));

        try {
          const meResponse = await api.get('/api/auth/me');
          if (meResponse.data) {
            dispatch(setUser(meResponse.data));
          }
        } catch (meErr) {
          console.warn('Failed to fetch /api/auth/me:', meErr);
        }

        // 2. Automatically record Landing Enquiry in SuperAdmin!
        const selectedPlanObj =
          plansList.find((p) => p.id === selectedPlanId) ||
          plansList.find((p) => p.isTrial) ||
          plansList[0];

        try {
          await api.post('/api/public/inquiries', {
            name: name.trim(),
            email: email.trim().toLowerCase(),
            phone: phone.trim(),
            company: gymName.trim(),
            city: city.trim(),
            planName: selectedPlanObj?.name || '7 Days Free Trial',
            source: 'REGISTRATION',
            message: `Gym Registration: ${gymName.trim()} (${city.trim() || 'Facility'}) - Plan: ${selectedPlanObj?.name || '7 Days Free Trial'}`,
          });
        } catch (inqErr) {
          console.warn('Inquiry record note:', inqErr);
        }

        // 3. Save Gym Details in Gym Owner Service
        try {
          const timeoutPromise = new Promise((_, reject) =>
            setTimeout(() => reject(new Error('timeout')), 4000)
          );
          await Promise.race([
            gymOwnerApi.put(
              '/api/owner/gym/profile',
              {
                name: gymName.trim(),
                email: gymEmail.trim() || email.trim().toLowerCase(),
                phone: gymPhone.trim() || phone.trim(),
                address: gymAddress.trim(),
                city: city.trim(),
                state: state.trim(),
                pincode: pincode.trim(),
                ownerName: name.trim(),
                ownerPhone: phone.trim(),
                ownerEmail: email.trim().toLowerCase(),
              },
              {
                headers: { Authorization: `Bearer ${token}` },
              }
            ),
            timeoutPromise,
          ]);
        } catch (gymErr) {
          console.warn('Gym profile save note:', gymErr);
        }

        // 4. Activate selected plan & enter dashboard directly
        await handleActivatePlan(selectedPlanObj, token);
        return;
      } else {
        onClose();
        navigate('/', { replace: true });
      }
    } catch (err) {
      const errorMessage =
        err.message || err.response?.data?.message || 'Registration failed. Please try again.';
      setError(errorMessage);
      setIsSubmitting(false);
    }
  };

  const handleActivatePlan = async (plan, explicitToken = null) => {
    const planId = plan?.id || 'FREE_TRIAL';
    setActivatingPlanId(planId);

    const isTrialPlan =
      Boolean(plan?.isTrial) ||
      plan?.planType === 'TRIAL' ||
      (plan?.name && plan.name.toLowerCase().includes('trial')) ||
      plan?.monthlyPrice === 0 ||
      plan?.price === 0;

    const planTitle = plan?.name || (isTrialPlan ? '7 Days Free Trial' : 'Growth Pro Plan');
    const monthlyPrice = isTrialPlan ? 0 : (plan?.monthlyPrice || plan?.price || 1999);
    const yearlyPrice = isTrialPlan ? 0 : (plan?.yearlyPrice || plan?.price || 1599);
    const price = billingCycle === 'monthly' ? monthlyPrice : yearlyPrice;
    const maxBranches = plan?.maxBranches || 1;
    const maxMembers = plan?.maxMembers || (isTrialPlan ? 500 : 1500);

    const planPayload = {
      planName: planTitle,
      maxBranches,
      maxMembers,
      billingCycle: isTrialPlan ? 'TRIAL' : billingCycle.toUpperCase(),
      price,
      isTrial: isTrialPlan,
      trialDays: isTrialPlan ? 7 : 0,
      planType: isTrialPlan ? 'TRIAL' : 'SUBSCRIPTION',
    };

    try {
      const activeToken = explicitToken || localStorage.getItem('token');
      if (activeToken) {
        await gymOwnerApi.post('/api/owner/gym/select-plan', planPayload, {
          headers: { Authorization: `Bearer ${activeToken}` },
        });
      }
    } catch (err) {
      console.warn('Backend plan sync warning:', err);
    }

    localStorage.setItem(
      'gymSelectedPlan',
      JSON.stringify({
        ...planPayload,
        activatedAt: new Date().toISOString(),
      })
    );
    sessionStorage.removeItem('selectedPlanOnSignup');

    setActivatingPlanId(null);
    onClose();

    const gymTitle = formData.gymName?.trim() || user?.gymName || user?.gym?.name || 'Your Gym';

    try {
      await Swal.fire({
        title: isTrialPlan ? '7 Days Free Trial Activated!' : `${planTitle} Activated!`,
        text: isTrialPlan
          ? `Welcome ${gymTitle}! Your 7-day free trial is now active with full access to all 65+ modules.`
          : `Welcome ${gymTitle}! Your gym facility workspace is now active.`,
        icon: 'success',
        confirmButtonText: 'Enter Workspace',
        confirmButtonColor: '#ff2a2a',
        background: '#10141d',
        color: '#ffffff',
      });
    } catch (swalErr) {}

    navigate('/workspace', { replace: true });
  };

  return (
    <div className="auth-modal-backdrop p-2 p-md-3" onClick={onClose}>
      <div
        className="auth-modal-window position-relative"
        style={{
          maxWidth: currentStep === 'SELECT_PLAN' ? '880px' : '720px',
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          backgroundColor: '#0f1420',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          borderRadius: '16px',
          padding: currentStep === 'SELECT_PLAN' ? '1.25rem 1.4rem' : '1.75rem 2rem',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.9), 0 0 35px rgba(255, 42, 42, 0.15)',
          transition: 'all 0.25s ease',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="btn text-muted position-absolute top-0 end-0 m-3 p-1 rounded-circle border-0 d-flex align-items-center justify-content-center"
          style={{ width: '32px', height: '32px', background: 'rgba(255,255,255,0.06)' }}
          aria-label="Close Modal"
        >
          <X size={16} className="text-silver hover-red" />
        </button>

        {/* ==================== STEP 1: REGISTRATION (ACCOUNT & GYM DETAILS) ==================== */}
        {currentStep === 'REGISTER' && (
          <div>
            {/* Modal Header */}
            <div className="d-flex align-items-center gap-3 mb-3">
              <div
                className="d-flex align-items-center justify-content-center flex-shrink-0"
                style={{
                  width: '46px',
                  height: '46px',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, rgba(255, 42, 42, 0.2) 0%, rgba(255, 42, 42, 0.05) 100%)',
                  border: '1px solid rgba(255, 42, 42, 0.3)',
                  color: '#ff2a2a',
                }}
              >
                <Dumbbell size={22} />
              </div>
              <div>
                <h3 className="fw-bold text-white m-0 fs-5" style={{ letterSpacing: '-0.02em' }}>
                  Register Gym & Owner Account
                </h3>
                <p className="text-muted m-0 small" style={{ fontSize: '0.8rem' }}>
                  Complete your basic owner and facility profile to start your 14-day trial
                </p>
              </div>
            </div>

            {error && (
              <div
                className="auth-error-banner py-2 px-3 mb-3 d-flex align-items-center gap-2 rounded"
                role="alert"
                style={{ fontSize: '0.82rem', background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#fca5a5' }}
              >
                <AlertCircle size={16} className="flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleRegisterSubmit} noValidate>
              {/* --- SECTION 1: BASIC ACCOUNT DETAILS --- */}
              <div className="mb-3">
                <div className="d-flex align-items-center gap-2 mb-2 pb-1 border-bottom border-secondary border-opacity-25">
                  <User size={15} className="text-red" />
                  <span className="text-white fw-bold small text-uppercase" style={{ letterSpacing: '0.05em', fontSize: '0.78rem' }}>
                    1. Basic Account Details
                  </span>
                </div>

                <div className="row g-2">
                  <div className="col-12 col-md-6">
                    <label className="text-silver small fw-semibold d-block mb-1" style={{ fontSize: '0.78rem' }}>
                      Full Name <span className="text-danger">*</span>
                    </label>
                    <div
                      className="d-flex align-items-center rounded px-2.5 py-1.5"
                      style={{ background: 'rgba(255, 255, 255, 0.04)', border: '1px solid rgba(255, 255, 255, 0.1)' }}
                    >
                      <User size={15} className="text-muted me-2 flex-shrink-0" />
                      <input
                        type="text"
                        name="name"
                        className="bg-transparent border-0 text-white w-100 py-1"
                        style={{ outline: 'none', fontSize: '0.86rem' }}
                        placeholder="e.g. Rahul Sharma"
                        value={formData.name}
                        onChange={handleChange}
                        disabled={isSubmitting}
                        required
                      />
                    </div>
                  </div>

                  <div className="col-12 col-md-6">
                    <label className="text-silver small fw-semibold d-block mb-1" style={{ fontSize: '0.78rem' }}>
                      Account Email <span className="text-danger">*</span>
                    </label>
                    <div
                      className="d-flex align-items-center rounded px-2.5 py-1.5"
                      style={{ background: 'rgba(255, 255, 255, 0.04)', border: '1px solid rgba(255, 255, 255, 0.1)' }}
                    >
                      <Mail size={15} className="text-muted me-2 flex-shrink-0" />
                      <input
                        type="email"
                        name="email"
                        className="bg-transparent border-0 text-white w-100 py-1"
                        style={{ outline: 'none', fontSize: '0.86rem' }}
                        placeholder="owner@example.com"
                        value={formData.email}
                        onChange={handleChange}
                        autoComplete="email"
                        disabled={isSubmitting}
                        required
                      />
                    </div>
                  </div>

                  <div className="col-12 col-md-4">
                    <label className="text-silver small fw-semibold d-block mb-1" style={{ fontSize: '0.78rem' }}>
                      Mobile Number <span className="text-danger">*</span>
                    </label>
                    <div
                      className="d-flex align-items-center rounded px-2.5 py-1.5"
                      style={{ background: 'rgba(255, 255, 255, 0.04)', border: '1px solid rgba(255, 255, 255, 0.1)' }}
                    >
                      <Phone size={15} className="text-muted me-2 flex-shrink-0" />
                      <input
                        type="tel"
                        name="phone"
                        className="bg-transparent border-0 text-white w-100 py-1"
                        style={{ outline: 'none', fontSize: '0.86rem' }}
                        placeholder="+91 98765 43210"
                        value={formData.phone}
                        onChange={handleChange}
                        disabled={isSubmitting}
                        required
                      />
                    </div>
                  </div>

                  <div className="col-12 col-md-4">
                    <label className="text-silver small fw-semibold d-block mb-1" style={{ fontSize: '0.78rem' }}>
                      Password <span className="text-danger">*</span>
                    </label>
                    <div
                      className="d-flex align-items-center rounded px-2.5 py-1.5"
                      style={{ background: 'rgba(255, 255, 255, 0.04)', border: '1px solid rgba(255, 255, 255, 0.1)' }}
                    >
                      <Lock size={15} className="text-muted me-2 flex-shrink-0" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        className="bg-transparent border-0 text-white w-100 py-1"
                        style={{ outline: 'none', fontSize: '0.86rem' }}
                        placeholder="min 6 chars"
                        value={formData.password}
                        onChange={handleChange}
                        autoComplete="new-password"
                        disabled={isSubmitting}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="btn text-muted p-0 border-0 ms-1"
                        tabIndex="-1"
                      >
                        {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </div>

                  <div className="col-12 col-md-4">
                    <label className="text-silver small fw-semibold d-block mb-1" style={{ fontSize: '0.78rem' }}>
                      Confirm Password <span className="text-danger">*</span>
                    </label>
                    <div
                      className="d-flex align-items-center rounded px-2.5 py-1.5"
                      style={{ background: 'rgba(255, 255, 255, 0.04)', border: '1px solid rgba(255, 255, 255, 0.1)' }}
                    >
                      <Lock size={15} className="text-muted me-2 flex-shrink-0" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="confirmPassword"
                        className="bg-transparent border-0 text-white w-100 py-1"
                        style={{ outline: 'none', fontSize: '0.86rem' }}
                        placeholder="Re-enter password"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        autoComplete="new-password"
                        disabled={isSubmitting}
                        required
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* --- SECTION 2: GYM FACILITY DETAILS --- */}
              <div className="mb-4">
                <div className="d-flex align-items-center gap-2 mb-2 pb-1 border-bottom border-secondary border-opacity-25">
                  <Building2 size={15} className="text-red" />
                  <span className="text-white fw-bold small text-uppercase" style={{ letterSpacing: '0.05em', fontSize: '0.78rem' }}>
                    2. Gym Facility Details
                  </span>
                </div>

                <div className="row g-2">
                  <div className="col-12">
                    <label className="text-silver small fw-semibold d-block mb-1" style={{ fontSize: '0.78rem' }}>
                      Gym / Brand Name <span className="text-danger">*</span>
                    </label>
                    <div
                      className="d-flex align-items-center rounded px-2.5 py-1.5"
                      style={{ background: 'rgba(255, 255, 255, 0.04)', border: '1px solid rgba(255, 255, 255, 0.1)' }}
                    >
                      <Building2 size={15} className="text-muted me-2 flex-shrink-0" />
                      <input
                        type="text"
                        name="gymName"
                        className="bg-transparent border-0 text-white w-100 py-1"
                        style={{ outline: 'none', fontSize: '0.86rem' }}
                        placeholder="e.g. Ro-Fitness Iron Club"
                        value={formData.gymName}
                        onChange={handleChange}
                        disabled={isSubmitting}
                        required
                      />
                    </div>
                  </div>

                  <div className="col-12 col-md-6">
                    <label className="text-silver small fw-semibold d-block mb-1" style={{ fontSize: '0.78rem' }}>
                      Gym Official Phone Number
                    </label>
                    <div
                      className="d-flex align-items-center rounded px-2.5 py-1.5"
                      style={{ background: 'rgba(255, 255, 255, 0.04)', border: '1px solid rgba(255, 255, 255, 0.1)' }}
                    >
                      <Phone size={15} className="text-muted me-2 flex-shrink-0" />
                      <input
                        type="tel"
                        name="gymPhone"
                        className="bg-transparent border-0 text-white w-100 py-1"
                        style={{ outline: 'none', fontSize: '0.86rem' }}
                        placeholder="e.g. +91 91234 56789"
                        value={formData.gymPhone}
                        onChange={handleChange}
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>

                  <div className="col-12 col-md-6">
                    <label className="text-silver small fw-semibold d-block mb-1" style={{ fontSize: '0.78rem' }}>
                      Gym Official Email
                    </label>
                    <div
                      className="d-flex align-items-center rounded px-2.5 py-1.5"
                      style={{ background: 'rgba(255, 255, 255, 0.04)', border: '1px solid rgba(255, 255, 255, 0.1)' }}
                    >
                      <Mail size={15} className="text-muted me-2 flex-shrink-0" />
                      <input
                        type="email"
                        name="gymEmail"
                        className="bg-transparent border-0 text-white w-100 py-1"
                        style={{ outline: 'none', fontSize: '0.86rem' }}
                        placeholder="e.g. contact@rofitness.com"
                        value={formData.gymEmail}
                        onChange={handleChange}
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>

                  <div className="col-12">
                    <label className="text-silver small fw-semibold d-block mb-1" style={{ fontSize: '0.78rem' }}>
                      Gym Street Address
                    </label>
                    <div
                      className="d-flex align-items-center rounded px-2.5 py-1.5"
                      style={{ background: 'rgba(255, 255, 255, 0.04)', border: '1px solid rgba(255, 255, 255, 0.1)' }}
                    >
                      <MapPin size={15} className="text-muted me-2 flex-shrink-0" />
                      <input
                        type="text"
                        name="gymAddress"
                        className="bg-transparent border-0 text-white w-100 py-1"
                        style={{ outline: 'none', fontSize: '0.86rem' }}
                        placeholder="e.g. Plot 42, Ring Road, Near City Mall"
                        value={formData.gymAddress}
                        onChange={handleChange}
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>

                  <div className="col-12 col-md-4">
                    <label className="text-silver small fw-semibold d-block mb-1" style={{ fontSize: '0.78rem' }}>
                      City
                    </label>
                    <div
                      className="d-flex align-items-center rounded px-2.5 py-1.5"
                      style={{ background: 'rgba(255, 255, 255, 0.04)', border: '1px solid rgba(255, 255, 255, 0.1)' }}
                    >
                      <input
                        type="text"
                        name="city"
                        className="bg-transparent border-0 text-white w-100 py-1"
                        style={{ outline: 'none', fontSize: '0.86rem' }}
                        placeholder="e.g. Mumbai"
                        value={formData.city}
                        onChange={handleChange}
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>

                  <div className="col-12 col-md-4">
                    <label className="text-silver small fw-semibold d-block mb-1" style={{ fontSize: '0.78rem' }}>
                      State
                    </label>
                    <div
                      className="d-flex align-items-center rounded px-2.5 py-1.5"
                      style={{ background: 'rgba(255, 255, 255, 0.04)', border: '1px solid rgba(255, 255, 255, 0.1)' }}
                    >
                      <input
                        type="text"
                        name="state"
                        className="bg-transparent border-0 text-white w-100 py-1"
                        style={{ outline: 'none', fontSize: '0.86rem' }}
                        placeholder="e.g. Maharashtra"
                        value={formData.state}
                        onChange={handleChange}
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>

                  <div className="col-12 col-md-4">
                    <label className="text-silver small fw-semibold d-block mb-1" style={{ fontSize: '0.78rem' }}>
                      Pincode
                    </label>
                    <div
                      className="d-flex align-items-center rounded px-2.5 py-1.5"
                      style={{ background: 'rgba(255, 255, 255, 0.04)', border: '1px solid rgba(255, 255, 255, 0.1)' }}
                    >
                      <input
                        type="text"
                        name="pincode"
                        className="bg-transparent border-0 text-white w-100 py-1"
                        style={{ outline: 'none', fontSize: '0.86rem' }}
                        placeholder="e.g. 400001"
                        value={formData.pincode}
                        onChange={handleChange}
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* --- SECTION 3: SELECT SUBSCRIPTION PLAN --- */}
              <div className="mb-3">
                <div className="d-flex align-items-center justify-content-between mb-2 pb-1 border-bottom border-secondary border-opacity-25 flex-wrap gap-2">
                  <div className="d-flex align-items-center gap-2">
                    <CreditCard size={15} className="text-red" />
                    <span className="text-white fw-bold small text-uppercase" style={{ letterSpacing: '0.05em', fontSize: '0.78rem' }}>
                      3. Select Subscription Plan
                    </span>
                  </div>
                  <span
                    className="badge d-inline-flex align-items-center gap-1"
                    style={{
                      background: 'rgba(34, 197, 94, 0.15)',
                      border: '1px solid rgba(34, 197, 94, 0.4)',
                      color: '#4ade80',
                      fontSize: '0.68rem',
                      fontWeight: '700',
                      letterSpacing: '0.04em',
                      padding: '3px 8px',
                      borderRadius: '20px',
                    }}
                  >
                    ⚡ 7 DAYS FREE TRIAL AVAILABLE
                  </span>
                </div>

                <p className="text-muted small mb-2" style={{ fontSize: '0.78rem' }}>
                  Choose your plan below. The <strong className="text-white">7 Days Free Trial</strong> gives you instant access to all 65+ admin modules with ₹0 payment.
                </p>

                <div className="d-flex flex-column gap-2 mb-3">
                  {plansList.map((plan) => {
                    const isSelected = selectedPlanId === plan.id;
                    const isTrial =
                      Boolean(plan.isTrial) ||
                      plan.planType === 'TRIAL' ||
                      (plan.name && plan.name.toLowerCase().includes('trial')) ||
                      plan.price === 0;

                    return (
                      <div
                        key={plan.id}
                        onClick={() => setSelectedPlanId(plan.id)}
                        className="p-2.5 rounded d-flex align-items-center justify-content-between cursor-pointer transition-all"
                        style={{
                          cursor: 'pointer',
                          background: isSelected
                            ? isTrial
                              ? 'linear-gradient(90deg, rgba(34, 197, 94, 0.14) 0%, rgba(15, 20, 32, 0.95) 100%)'
                              : 'linear-gradient(90deg, rgba(255, 42, 42, 0.14) 0%, rgba(15, 20, 32, 0.95) 100%)'
                            : 'rgba(255, 255, 255, 0.03)',
                          border: isSelected
                            ? isTrial
                              ? '1.5px solid #22c55e'
                              : '1.5px solid #ff2a2a'
                            : '1px solid rgba(255, 255, 255, 0.08)',
                          boxShadow: isSelected
                            ? isTrial
                              ? '0 0 15px rgba(34, 197, 94, 0.2)'
                              : '0 0 15px rgba(255, 42, 42, 0.2)'
                            : 'none',
                        }}
                      >
                        <div className="d-flex align-items-center gap-2.5">
                          {/* Radio Checkbox */}
                          <div
                            className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                            style={{
                              width: '20px',
                              height: '20px',
                              border: isSelected
                                ? isTrial
                                  ? '2px solid #22c55e'
                                  : '2px solid #ff2a2a'
                                : '2px solid rgba(255, 255, 255, 0.3)',
                              background: isSelected
                                ? isTrial
                                  ? '#22c55e'
                                  : '#ff2a2a'
                                : 'transparent',
                            }}
                          >
                            {isSelected && <Check size={12} className="text-white fw-bold" />}
                          </div>

                          <div>
                            <div className="d-flex align-items-center gap-2 flex-wrap">
                              <span className="fw-bold text-white" style={{ fontSize: '0.88rem' }}>
                                {plan.name}
                              </span>
                              {isTrial ? (
                                <span
                                  className="badge"
                                  style={{
                                    background: '#22c55e',
                                    color: '#000',
                                    fontWeight: '800',
                                    fontSize: '0.62rem',
                                    borderRadius: '12px',
                                    padding: '2px 6px',
                                  }}
                                >
                                  ⚡ 7 DAYS FREE TRIAL
                                </span>
                              ) : plan.isPopular ? (
                                <span
                                  className="badge"
                                  style={{
                                    background: '#ff2a2a',
                                    color: '#fff',
                                    fontWeight: '800',
                                    fontSize: '0.62rem',
                                    borderRadius: '12px',
                                    padding: '2px 6px',
                                  }}
                                >
                                  POPULAR
                                </span>
                              ) : null}
                            </div>
                            <p className="text-muted m-0 small" style={{ fontSize: '0.75rem' }}>
                              {isTrial
                                ? 'All 65+ Modules Active • Valid for 7 Days • No Card Required'
                                : plan.description || `${plan.maxBranches} Branch • Up to ${plan.maxMembers} Members`}
                            </p>
                          </div>
                        </div>

                        <div className="text-end ps-2 flex-shrink-0">
                          {isTrial ? (
                            <div>
                              <span className="fw-bold text-success" style={{ fontSize: '1rem' }}>
                                FREE ₹0
                              </span>
                              <div className="text-muted" style={{ fontSize: '0.7rem' }}>
                                7 Days Access
                              </div>
                            </div>
                          ) : (
                            <div>
                              <span className="fw-bold text-white" style={{ fontSize: '0.95rem' }}>
                                ₹{plan.price || plan.monthlyPrice}
                              </span>
                              <span className="text-muted" style={{ fontSize: '0.75rem' }}>
                                /mo
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                className="btn-red w-100 py-2.5 d-flex align-items-center justify-content-center gap-2 rounded"
                style={{ fontWeight: '600', fontSize: '0.92rem' }}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="animate-spin" size={16} />
                    <span>Registering Facility & Setting up Demo...</span>
                  </>
                ) : (
                  <>
                    <span>Confirm Registration & Setup</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            <div className="text-center mt-3 pt-3 border-top border-dark">
              <p className="m-0 text-muted" style={{ fontSize: '0.82rem' }}>
                Already registered?{' '}
                <button
                  type="button"
                  onClick={onSwitchToLogin}
                  className="btn btn-link p-0 text-danger fw-semibold text-decoration-none"
                  style={{ fontSize: '0.82rem' }}
                >
                  Sign In to Your Facility
                </button>
              </p>
            </div>
          </div>
        )}

        {/* ==================== STEP 2: PLAN SELECTION POPUP ==================== */}
        {currentStep === 'SELECT_PLAN' && (
          <div className="text-center">
            <div className="d-flex align-items-center justify-content-center gap-1 mb-1">
              <Sparkles size={16} className="text-red" />
              <span className="badge bg-danger text-white px-2.5 py-0.5 text-uppercase" style={{ fontSize: '0.68rem', letterSpacing: '0.05em' }}>
                Step 2 of 2: Select SaaS Tier
              </span>
            </div>
            <h3 className="fw-bold text-white fs-4 mt-1 mb-1">
              CHOOSE YOUR <span className="text-red">SUBSCRIPTION PLAN</span>
            </h3>
            <p className="text-muted small mb-2 mb-md-3" style={{ fontSize: '0.78rem' }}>
              All plans include a <strong>14-Day Full Free Trial</strong>. No immediate card charge.
            </p>

            {/* Billing Toggle */}
            <div className="d-flex justify-content-center align-items-center mb-2.5 mb-md-3 gap-2">
              <button
                type="button"
                className={`btn btn-sm ${billingCycle === 'monthly' ? 'btn-danger' : 'btn-dark text-silver'}`}
                style={{ borderRadius: '20px', padding: '4px 14px', fontSize: '0.75rem', fontWeight: '600' }}
                onClick={() => setBillingCycle('monthly')}
              >
                Monthly
              </button>
              <button
                type="button"
                className={`btn btn-sm ${billingCycle === 'yearly' ? 'btn-danger' : 'btn-dark text-silver'}`}
                style={{ borderRadius: '20px', padding: '4px 14px', fontSize: '0.75rem', fontWeight: '600' }}
                onClick={() => setBillingCycle('yearly')}
              >
                Annual Billing
                <span className="badge bg-success text-dark ms-1" style={{ fontSize: '0.62rem' }}>
                  SAVE 20%
                </span>
              </button>
            </div>

            {/* Plans Grid */}
            <div className="row g-2 g-md-3 text-start">
              {plansList.map((plan) => {
                const isActivating = activatingPlanId === plan.id;
                const price = billingCycle === 'monthly' ? (plan.monthlyPrice || plan.price) : (plan.yearlyPrice || plan.price);
                const durationSuffix = plan.durationDays
                  ? plan.durationDays === 30
                    ? '/30 Days'
                    : `/${plan.durationDays} Days`
                  : '/mo';

                return (
                  <div key={plan.id} className="col-12 col-md-4">
                    <div
                      className={`h-100 d-flex flex-column justify-content-between p-2.5 p-lg-3 rounded-3 position-relative ${
                        plan.isPopular ? 'border-danger' : 'border-secondary'
                      }`}
                      style={{
                        background: plan.isPopular
                          ? 'linear-gradient(180deg, rgba(255,42,42,0.12) 0%, rgba(15,20,32,0.95) 100%)'
                          : 'rgba(255, 255, 255, 0.02)',
                        border: plan.isPopular
                          ? '1.5px solid #ff2a2a'
                          : '1px solid rgba(255, 255, 255, 0.1)',
                        boxShadow: plan.isPopular ? '0 0 16px rgba(255,42,42,0.2)' : 'none',
                      }}
                    >
                      {plan.isPopular && (
                        <span
                          className="badge position-absolute top-0 end-0 m-2 px-2 py-0.5"
                          style={{
                            background: '#ff2a2a',
                            color: '#fff',
                            fontSize: '0.6rem',
                            fontWeight: '800',
                            borderRadius: '10px',
                          }}
                        >
                          🔥 POPULAR
                        </span>
                      )}

                      <div>
                        <span className="text-muted fw-bold d-block" style={{ fontSize: '0.62rem', letterSpacing: '0.06em' }}>
                          {plan.tagline}
                        </span>
                        <h4 className="fw-bold text-white fs-6 mt-0.5 mb-1">{plan.name}</h4>
                        <p className="text-muted mb-1.5" style={{ fontSize: '0.7rem', minHeight: '26px', lineHeight: '1.25' }}>
                          {plan.description}
                        </p>

                        <div className="my-1.5">
                          <span className="fs-4 fw-bold text-white">${price}</span>
                          <span className="text-muted small" style={{ fontSize: '0.72rem' }}>{durationSuffix}</span>
                        </div>

                        <ul className="list-unstyled mb-2" style={{ fontSize: '0.7rem' }}>
                          {plan.features.map((feat, fidx) => (
                            <li key={fidx} className="d-flex align-items-center gap-1.5 mb-1 text-silver">
                              <CheckCircle2 size={12} className="text-red flex-shrink-0" />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <button
                        type="button"
                        onClick={() => confirmAndActivatePlan(plan)}
                        disabled={isActivating || activatingPlanId !== null}
                        className={`w-100 py-1.5 d-flex align-items-center justify-content-center gap-1.5 rounded ${
                          plan.isPopular ? 'btn-red' : 'btn-outline-red'
                        }`}
                        style={{ fontSize: '0.78rem', fontWeight: '600' }}
                      >
                        {isActivating ? (
                          <>
                            <Loader2 size={13} className="animate-spin" />
                            <span>Activating...</span>
                          </>
                        ) : (
                          <>
                            <span>{plan.buttonText || `Select ${plan.name}`}</span>
                            <ArrowRight size={13} />
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AuthRegisterModal;
