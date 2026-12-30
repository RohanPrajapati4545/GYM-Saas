import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import api from '../../services/api';
import gymOwnerApi from '../../services/gymOwnerApi';
import adminApi from '../../services/adminApi';
import DynamicLogo from '../DynamicLogo';
import { Loader2, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import Swal from 'sweetalert2';

const DEFAULT_TRIAL_PLAN = {
  id: 'FREE_TRIAL',
  name: '7 Days Free Trial',
  price: 0,
  isTrial: true,
  planType: 'TRIAL',
  billingCycle: 'TRIAL',
  maxBranches: 1,
  maxMembers: 500,
};

const OAuthOnboardingModal = ({ isOpen, onComplete }) => {
  const { user } = useSelector((state) => state.auth);
  const [plans, setPlans] = useState([DEFAULT_TRIAL_PLAN]);
  const [selectedPlanId, setSelectedPlanId] = useState('FREE_TRIAL');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    phone: user?.phone || '',
    gymName: '',
    city: '',
    state: '',
    address: '',
    pincode: '',
  });

  useEffect(() => {
    if (!isOpen) return;
    const fetchPlans = async () => {
      try {
        const res = await adminApi.get('/api/public/plans');
        if (res.data?.data && Array.isArray(res.data.data) && res.data.data.length > 0) {
          const active = res.data.data.filter((p) => p.isActive !== false);
          const hasTrial = active.some((p) => p.isTrial || p.price === 0);
          const merged = hasTrial ? active : [DEFAULT_TRIAL_PLAN, ...active];
          setPlans(merged);
          setSelectedPlanId(merged[0]._id || merged[0].id || 'FREE_TRIAL');
        }
      } catch (e) {
        // Keep default trial plan
      }
    };
    fetchPlans();
  }, [isOpen]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { phone, gymName, city, state, address, pincode } = formData;

    if (!phone.trim()) {
      setError('Phone number is required');
      return;
    }
    if (!gymName.trim()) {
      setError('Gym / Brand name is required');
      return;
    }
    if (!city.trim()) {
      setError('City is required');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const selectedPlan =
        plans.find((p) => (p._id || p.id) === selectedPlanId) || DEFAULT_TRIAL_PLAN;

      const isTrialPlan =
        Boolean(selectedPlan.isTrial) ||
        selectedPlan.planType === 'TRIAL' ||
        Number(selectedPlan.price) === 0;

      const planPayload = {
        planName: selectedPlan.name || '7 Days Free Trial',
        maxBranches: selectedPlan.maxBranches || 1,
        maxMembers: selectedPlan.maxMembers || 500,
        billingCycle: isTrialPlan ? 'TRIAL' : selectedPlan.billingCycle || 'MONTHLY',
        price: isTrialPlan ? 0 : Number(selectedPlan.price) || 0,
        isTrial: isTrialPlan,
        trialDays: isTrialPlan ? 7 : 0,
        planType: isTrialPlan ? 'TRIAL' : 'SUBSCRIPTION',
      };

      // 1. Save Gym Details in Gym Owner Service (marks isConfigured = true)
      await gymOwnerApi.put('/api/owner/gym/profile', {
        name: gymName.trim(),
        email: user?.email || '',
        phone: phone.trim(),
        address: address.trim(),
        city: city.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
        ownerName: user?.name || 'Gym Owner',
        ownerPhone: phone.trim(),
        ownerEmail: user?.email || '',
      });

      // 2. Activate Selected Plan
      await gymOwnerApi.post('/api/owner/gym/select-plan', planPayload).catch(() => {});

      localStorage.setItem(
        'gymSelectedPlan',
        JSON.stringify({ ...planPayload, activatedAt: new Date().toISOString() })
      );

      // 3. Send Full Registration Details to Super Admin Inquiries / CRM
      await api
        .post('/api/public/inquiries', {
          name: user?.name || 'Gym Owner',
          email: user?.email || '',
          phone: phone.trim(),
          company: gymName.trim(),
          city: city.trim(),
          planName: planPayload.planName,
          source: 'OAUTH_REGISTRATION',
          message: `OAuth Registration (${user?.authProvider || 'OAUTH'}): ${gymName.trim()} (${city.trim()}) - Plan: ${planPayload.planName}`,
        })
        .catch(() => {});

      await Swal.fire({
        title: 'Gym Setup Complete!',
        text: `Welcome ${gymName.trim()}! Your details are synced and workspace is ready.`,
        icon: 'success',
        timer: 1600,
        showConfirmButton: false,
        background: '#10141d',
        color: '#ffffff',
      });

      if (onComplete) onComplete();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save gym details. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-2 p-md-4"
      style={{
        zIndex: 1200,
        backgroundColor: 'rgba(5, 7, 12, 0.85)',
        backdropFilter: 'blur(8px)',
      }}
    >
      <div
        className="w-100 overflow-hidden shadow-lg"
        style={{
          maxWidth: '860px',
          borderRadius: '20px',
          backgroundColor: '#ffffff',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.65)',
        }}
      >
        <div className="row g-0">
          {/* Left Red Brand Panel (matching reference style) */}
          <div
            className="col-md-5 d-flex flex-column justify-content-between p-4 p-md-5 text-white"
            style={{
              background: 'linear-gradient(155deg, #ff2a2a 0%, #c8102e 100%)',
            }}
          >
            <div>
              <div className="mb-4">
                <DynamicLogo size="medium" subtitle="GYM SAAS" />
              </div>
              <h2 className="fw-bold mb-2" style={{ fontSize: '1.85rem', lineHeight: 1.2 }}>
                Welcome, {user?.name?.split(' ')[0] || 'Owner'}!
              </h2>
              <p className="mb-4" style={{ opacity: 0.92, fontSize: '0.92rem', lineHeight: 1.55 }}>
                Your {user?.authProvider || 'OAuth'} account is connected. Complete your gym facility details so Admin can activate your full multi-branch workspace.
              </p>

              <div
                className="p-3 rounded-3"
                style={{ backgroundColor: 'rgba(0, 0, 0, 0.18)', border: '1px solid rgba(255,255,255,0.2)' }}
              >
                <div className="d-flex align-items-center gap-2 mb-1">
                  <CheckCircle2 size={16} />
                  <span className="fw-semibold" style={{ fontSize: '0.84rem' }}>Verified Account</span>
                </div>
                <div className="text-truncate" style={{ fontSize: '0.82rem', opacity: 0.9 }}>
                  {user?.email}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.2)', fontSize: '0.78rem', opacity: 0.85 }}>
              Takes less than 30 seconds • Instant Dashboard Access
            </div>
          </div>

          {/* Right White Form Panel */}
          <div className="col-md-7 p-4 p-md-5 bg-white text-dark">
            <div className="mb-3">
              <h3 className="fw-bold m-0" style={{ color: '#e11d48', fontSize: '1.55rem' }}>
                Complete Gym Setup
              </h3>
              <p className="text-muted m-0 mt-1" style={{ fontSize: '0.86rem' }}>
                Enter your gym details to notify Admin & unlock your workspace
              </p>
            </div>

            {error && (
              <div className="alert alert-danger py-2 px-3 d-flex align-items-center gap-2 small mb-3">
                <AlertCircle size={15} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="row g-3">
              <div className="col-12 col-sm-6">
                <label className="form-label fw-semibold small text-secondary mb-1">Gym / Brand Name *</label>
                <input
                  type="text"
                  name="gymName"
                  className="form-control"
                  placeholder="e.g. IronCore Fitness"
                  value={formData.gymName}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="col-12 col-sm-6">
                <label className="form-label fw-semibold small text-secondary mb-1">Phone Number *</label>
                <input
                  type="tel"
                  name="phone"
                  className="form-control"
                  placeholder="+91 98765 43210"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="col-12 col-sm-6">
                <label className="form-label fw-semibold small text-secondary mb-1">City *</label>
                <input
                  type="text"
                  name="city"
                  className="form-control"
                  placeholder="e.g. Indore"
                  value={formData.city}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="col-12 col-sm-6">
                <label className="form-label fw-semibold small text-secondary mb-1">State</label>
                <input
                  type="text"
                  name="state"
                  className="form-control"
                  placeholder="e.g. Madhya Pradesh"
                  value={formData.state}
                  onChange={handleChange}
                />
              </div>

              <div className="col-12 col-sm-8">
                <label className="form-label fw-semibold small text-secondary mb-1">Gym Address</label>
                <input
                  type="text"
                  name="address"
                  className="form-control"
                  placeholder="Street, Landmark"
                  value={formData.address}
                  onChange={handleChange}
                />
              </div>

              <div className="col-12 col-sm-4">
                <label className="form-label fw-semibold small text-secondary mb-1">Pincode</label>
                <input
                  type="text"
                  name="pincode"
                  className="form-control"
                  placeholder="452001"
                  value={formData.pincode}
                  onChange={handleChange}
                />
              </div>

              <div className="col-12">
                <label className="form-label fw-semibold small text-secondary mb-1">Select Plan</label>
                <select
                  className="form-select"
                  value={selectedPlanId}
                  onChange={(e) => setSelectedPlanId(e.target.value)}
                >
                  {plans.map((p) => {
                    const pid = p._id || p.id;
                    const priceText = Number(p.price) === 0 || p.isTrial ? 'Free (7 Days)' : `₹${p.price}/mo`;
                    return (
                      <option key={pid} value={pid}>
                        {p.name} — {priceText}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="col-12 mt-3">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn w-100 text-white fw-bold py-2 d-flex align-items-center justify-content-center gap-2"
                  style={{
                    backgroundColor: '#ff2a2a',
                    borderRadius: '999px',
                    fontSize: '0.95rem',
                  }}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="animate-spin" size={17} />
                      <span>Saving & Activating...</span>
                    </>
                  ) : (
                    <>
                      <span>Complete Setup & Enter Workspace</span>
                      <ArrowRight size={17} />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OAuthOnboardingModal;
