import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import api from '../../services/api';
import gymOwnerApi from '../../services/gymOwnerApi';
import adminApi from '../../services/adminApi';
import { Loader2, ArrowRight, AlertCircle, X } from 'lucide-react';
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

const OAuthOnboardingModal = ({ isOpen, initialGymData, onComplete, onSkip }) => {
  const { user } = useSelector((state) => state.auth);
  const [plans, setPlans] = useState([DEFAULT_TRIAL_PLAN]);
  const [selectedPlanId, setSelectedPlanId] = useState('FREE_TRIAL');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    phone: '',
    gymName: '',
    gymPhone: '',
    gymEmail: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
  });

  useEffect(() => {
    if (!isOpen) return;
    setFormData({
      phone: initialGymData?.ownerPhone || user?.phone || '',
      gymName: initialGymData?.name || '',
      gymPhone: initialGymData?.phone || '',
      gymEmail: initialGymData?.email || user?.email || '',
      address: initialGymData?.address || '',
      city: initialGymData?.city || '',
      state: initialGymData?.state || '',
      pincode: initialGymData?.pincode || '',
    });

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
  }, [isOpen, initialGymData, user]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { phone, gymName, gymPhone, gymEmail, city, state, address, pincode } = formData;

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

      // 1. Save Gym Details in Gym Owner Service
      await gymOwnerApi.put('/api/owner/gym/profile', {
        name: gymName.trim() || `${user?.name || 'My'} Gym`,
        email: gymEmail.trim() || user?.email || '',
        phone: gymPhone.trim() || phone.trim(),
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

      // 3. Send Registration Details to Super Admin Inquiries / CRM
      await api
        .post('/api/public/inquiries', {
          name: user?.name || 'Gym Owner',
          email: user?.email || '',
          phone: phone.trim() || gymPhone.trim(),
          company: gymName.trim() || `${user?.name || 'My'} Gym`,
          city: city.trim(),
          planName: planPayload.planName,
          source: 'OAUTH_REGISTRATION',
          message: `OAuth Registration (${user?.authProvider || 'OAUTH'}): ${gymName.trim() || 'Gym'} (${city.trim() || 'City'}) - Plan: ${planPayload.planName}`,
        })
        .catch(() => {});

      await Swal.fire({
        title: 'Gym Details Saved!',
        text: 'Your gym profile has been updated and synced.',
        icon: 'success',
        timer: 1400,
        showConfirmButton: false,
        background: '#000000',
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
      className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
      style={{
        zIndex: 1200,
        backgroundColor: 'rgba(0, 0, 0, 0.52)',
      }}
    >
      <div
        className="w-100 position-relative text-white"
        style={{
          maxWidth: '490px',
          maxHeight: '88vh',
          overflowY: 'auto',
          borderRadius: '12px',
          backgroundColor: '#000000',
          border: '1px solid rgba(255, 255, 255, 0.16)',
          boxShadow: '0 12px 32px rgba(0, 0, 0, 0.65)',
          padding: '20px 22px',
        }}
      >
        <div className="d-flex justify-content-between align-items-start mb-3 pb-2" style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.1)' }}>
          <div>
            <h5 className="fw-bold m-0 text-white" style={{ fontSize: '1.05rem' }}>
              Complete Gym Profile
            </h5>
            <p className="m-0 mt-1" style={{ color: '#94a3b8', fontSize: '0.78rem' }}>
              Your profile has missing details. Fill them now or skip for later.
            </p>
          </div>
          <button
            type="button"
            onClick={onSkip}
            className="btn p-1 rounded-circle d-flex align-items-center justify-content-center ms-2"
            style={{
              width: '28px',
              height: '28px',
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              color: '#ffffff',
              border: 'none',
              flexShrink: 0,
            }}
            aria-label="Skip Onboarding"
            title="Skip"
          >
            <X size={16} color="#ffffff" />
          </button>
        </div>

        {error && (
          <div className="alert alert-danger py-2 px-3 d-flex align-items-center gap-2 small mb-3">
            <AlertCircle size={14} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="row g-2">
          <div className="col-6">
            <label className="fw-semibold text-white mb-1 d-block" style={{ fontSize: '0.75rem' }}>
              Mobile Number
            </label>
            <input
              type="tel"
              name="phone"
              className="input-athletic py-2"
              style={{ paddingLeft: '10px', fontSize: '0.82rem' }}
              placeholder="+91 98765 43210"
              value={formData.phone}
              onChange={handleChange}
            />
          </div>

          <div className="col-6">
            <label className="fw-semibold text-white mb-1 d-block" style={{ fontSize: '0.75rem' }}>
              Gym / Brand Name
            </label>
            <input
              type="text"
              name="gymName"
              className="input-athletic py-2"
              style={{ paddingLeft: '10px', fontSize: '0.82rem' }}
              placeholder="e.g. Ro-Fitness Club"
              value={formData.gymName}
              onChange={handleChange}
            />
          </div>

          <div className="col-6">
            <label className="fw-semibold text-white mb-1 d-block" style={{ fontSize: '0.75rem' }}>
              Gym Phone
            </label>
            <input
              type="tel"
              name="gymPhone"
              className="input-athletic py-2"
              style={{ paddingLeft: '10px', fontSize: '0.82rem' }}
              placeholder="+91 91234 56789"
              value={formData.gymPhone}
              onChange={handleChange}
            />
          </div>

          <div className="col-6">
            <label className="fw-semibold text-white mb-1 d-block" style={{ fontSize: '0.75rem' }}>
              Gym Email
            </label>
            <input
              type="email"
              name="gymEmail"
              className="input-athletic py-2"
              style={{ paddingLeft: '10px', fontSize: '0.82rem' }}
              placeholder="contact@gym.com"
              value={formData.gymEmail}
              onChange={handleChange}
            />
          </div>

          <div className="col-12">
            <label className="fw-semibold text-white mb-1 d-block" style={{ fontSize: '0.75rem' }}>
              Street Address
            </label>
            <input
              type="text"
              name="address"
              className="input-athletic py-2"
              style={{ paddingLeft: '10px', fontSize: '0.82rem' }}
              placeholder="Plot 42, Ring Road, Near City Mall"
              value={formData.address}
              onChange={handleChange}
            />
          </div>

          <div className="col-4">
            <label className="fw-semibold text-white mb-1 d-block" style={{ fontSize: '0.75rem' }}>
              City
            </label>
            <input
              type="text"
              name="city"
              className="input-athletic py-2"
              style={{ paddingLeft: '10px', fontSize: '0.82rem' }}
              placeholder="Indore"
              value={formData.city}
              onChange={handleChange}
            />
          </div>

          <div className="col-4">
            <label className="fw-semibold text-white mb-1 d-block" style={{ fontSize: '0.75rem' }}>
              State
            </label>
            <input
              type="text"
              name="state"
              className="input-athletic py-2"
              style={{ paddingLeft: '10px', fontSize: '0.82rem' }}
              placeholder="MP"
              value={formData.state}
              onChange={handleChange}
            />
          </div>

          <div className="col-4">
            <label className="fw-semibold text-white mb-1 d-block" style={{ fontSize: '0.75rem' }}>
              Pincode
            </label>
            <input
              type="text"
              name="pincode"
              className="input-athletic py-2"
              style={{ paddingLeft: '10px', fontSize: '0.82rem' }}
              placeholder="452001"
              value={formData.pincode}
              onChange={handleChange}
            />
          </div>

          <div className="col-12">
            <label className="fw-semibold text-white mb-1 d-block" style={{ fontSize: '0.75rem' }}>
              Subscription Plan
            </label>
            <select
              className="input-athletic py-2"
              style={{ paddingLeft: '10px', fontSize: '0.82rem' }}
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

          <div className="col-12 mt-3 pt-2 d-flex gap-2 justify-content-end" style={{ borderTop: '1px solid rgba(255, 255, 255, 0.1)' }}>
            <button
              type="button"
              onClick={onSkip}
              className="btn btn-outline-light btn-sm px-3 py-2 fw-semibold"
              style={{ borderRadius: '6px', borderColor: 'rgba(255,255,255,0.22)', fontSize: '0.82rem' }}
            >
              Skip
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-red btn-sm px-3 py-2 d-flex align-items-center justify-content-center gap-2"
              style={{ fontSize: '0.82rem' }}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="animate-spin" size={14} />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <span>Save & Continue</span>
                  <ArrowRight size={14} />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default OAuthOnboardingModal;
