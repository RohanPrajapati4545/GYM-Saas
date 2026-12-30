import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { clearAuth } from '../../store/slices/authSlice';
import DynamicLogo from '../../components/DynamicLogo';
import gymOwnerApi from '../../services/gymOwnerApi';
import OAuthOnboardingModal from '../../components/modals/OAuthOnboardingModal';
import Swal from 'sweetalert2';
import {
  LayoutDashboard,
  GitBranch,
  Users,
  UserCheck,
  CalendarCheck2,
  Settings,
  LogOut,
  Bell,
  Search,
  Plus,
  PlusCircle,
  Edit2,
  Trash2,
  QrCode,
  CheckCircle2,
  CheckCircle,
  AlertTriangle,
  TrendingUp,
  Activity,
  Award,
  Clock,
  ChevronRight,
  Shield,
  Building2,
  Flame,
  MapPin,
  Phone,
  Mail,
  Lock,
  UserPlus,
  RefreshCw,
  Loader2,
  DollarSign,
  Menu,
  X,
  Radio,
  Check,
  ArrowRight,
  Zap,
  Sparkles,
  CreditCard,
} from 'lucide-react';

const FALLBACK_PLANS = [
  {
    _id: 'STARTER',
    name: 'Starter Gym Plan',
    tagline: 'SINGLE BOUTIQUE CLUB',
    description: 'Perfect for standalone gym clubs and single-owner fitness facilities.',
    price: 1999,
    monthlyPrice: 1999,
    yearlyPrice: 1599,
    maxBranches: 1,
    maxMembers: 300,
    features: [
      '1 Gym Location Branch',
      'Up to 300 Active Members',
      'WhatsApp Invoicing & Receipts',
      'Biometric / RFID Attendance Tracking',
      'Staff & Trainer Attendance Logs',
      'Standard Support',
    ],
  },
  {
    _id: 'GROWTH_PRO',
    name: 'Growth Pro Plan',
    tagline: 'MULTI-BRANCH & BIOMETRIC GATE',
    description: 'Our most popular plan for expanding gyms requiring multi-branch control & turnstiles.',
    price: 4999,
    monthlyPrice: 4999,
    yearlyPrice: 3999,
    maxBranches: 5,
    maxMembers: 1500,
    isPopular: true,
    features: [
      'Up to 5 Gym Branches',
      'Up to 1,500 Active Members',
      'Full Biometric & RFID Turnstile Gate Access',
      'Multi-Branch Consolidated Analytics',
      'Coach & Trainer PT Commission Management',
      'Priority WhatsApp & Phone Support',
    ],
  },
  {
    _id: 'ENTERPRISE',
    name: 'Enterprise Scale Plan',
    tagline: 'FRANCHISE NETWORKS & CHAINS',
    description: 'Unlimited capacity for premium fitness chains and multi-city franchises.',
    price: 9999,
    monthlyPrice: 9999,
    yearlyPrice: 7999,
    maxBranches: 999,
    maxMembers: 999999,
    features: [
      'Unlimited Gym Branches',
      'Unlimited Active Members',
      'Unlimited Turnstile & Facial Recognition Gates',
      'Custom White-Label Branding',
      'Dedicated Account Manager',
      '24/7 Dedicated Priority Hotline',
    ],
  },
];

const Dashboard = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const userRole = user?.role || 'GYM_OWNER';

  const [activeTab, setActiveTab] = useState('Overview');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // Data States
  const [dashboardData, setDashboardData] = useState(null);
  const [branches, setBranches] = useState([]);
  const [managers, setManagers] = useState([]);
  const [members, setMembers] = useState([]);
  const [attendanceLogs, setAttendanceLogs] = useState([]);
  const [gymProfile, setGymProfile] = useState(null);

  // Filters
  const [memberSearch, setMemberSearch] = useState('');
  const [memberBranchFilter, setMemberBranchFilter] = useState('');
  const [attendanceBranchFilter, setAttendanceBranchFilter] = useState('');

  // Modals
  const [showBranchModal, setShowBranchModal] = useState(false);
  const [editingBranch, setEditingBranch] = useState(null);
  const [branchForm, setBranchForm] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    city: 'Mumbai',
    state: 'Maharashtra',
    openingTime: '06:00 AM',
    closingTime: '10:00 PM',
    capacity: 300,
    managerId: '',
  });

  const [showManagerModal, setShowManagerModal] = useState(false);
  const [editingManager, setEditingManager] = useState(null);
  const [managerForm, setManagerForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    branchId: '',
  });

  const [showMemberModal, setShowMemberModal] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [memberForm, setMemberForm] = useState({
    name: '',
    email: '',
    phone: '',
    gender: 'MALE',
    branchId: '',
    planType: 'MONTHLY',
    amountPaid: 50,
    rfidTag: '',
    emergencyContact: '',
    durationDays: 30,
  });

  const [gymForm, setGymForm] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    country: 'India',
  });



  // Quick Facility Specs Alert State (2-3 extra optional fields)
  const [showQuickSpecsModal, setShowQuickSpecsModal] = useState(false);
  const [dismissGymAlert, setDismissGymAlert] = useState(false);
  const [quickSpecsForm, setQuickSpecsForm] = useState({
    facilityType: 'Commercial Gym & Fitness Club',
    operatingHours: '06:00 AM - 10:00 PM',
    supportContact: '',
  });
  const [savingSpecs, setSavingSpecs] = useState(false);

  // Plan Renewal & Trial States
  const [availablePlans, setAvailablePlans] = useState([]);
  const [showRenewModal, setShowRenewModal] = useState(false);
  const [showOAuthOnboarding, setShowOAuthOnboarding] = useState(false);
  const [renewingPlanId, setRenewingPlanId] = useState(null);
  const [renewCycle, setRenewCycle] = useState('monthly');

  const handleLogout = () => {
    Swal.fire({
      title: 'Logout?',
      text: 'Are you sure you want to end your gym owner session?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#ff2a2a',
      cancelButtonColor: '#1e2433',
      confirmButtonText: 'Yes, Logout',
      cancelButtonText: 'Cancel',
      background: '#10141d',
      color: '#ffffff',
    }).then((result) => {
      if (result.isConfirmed) {
        localStorage.removeItem('token');
        localStorage.removeItem('isFirstTimeRegistration');
        dispatch(clearAuth());
        Swal.fire({
          title: 'Logged Out',
          text: 'You have been logged out successfully.',
          icon: 'success',
          timer: 1000,
          showConfirmButton: false,
          background: '#10141d',
          color: '#ffffff',
        });
        navigate('/', { replace: true });
      }
    });
  };

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    const mainEl = document.querySelector('.dashboard-main');
    if (mainEl) mainEl.scrollTop = 0;
  }, [activeTab]);

  // Fetch all Gym Owner Data
  const loadData = async () => {
    try {
      setLoading(true);
      const [dashRes, branchRes, mgrRes, memRes, attRes, gymRes, plansRes] = await Promise.allSettled([
        gymOwnerApi.get('/api/owner/dashboard/stats'),
        gymOwnerApi.get('/api/owner/branches'),
        gymOwnerApi.get('/api/owner/branch-managers'),
        gymOwnerApi.get('/api/owner/members'),
        gymOwnerApi.get('/api/owner/attendance'),
        gymOwnerApi.get('/api/owner/gym/profile'),
        gymOwnerApi.get('/api/public/plans'),
      ]);

      if (dashRes.status === 'fulfilled' && dashRes.value.data?.success) {
        setDashboardData(dashRes.value.data.data);
      }
      if (branchRes.status === 'fulfilled' && branchRes.value.data?.success) {
        setBranches(branchRes.value.data.data);
      }
      if (mgrRes.status === 'fulfilled' && mgrRes.value.data?.success) {
        setManagers(mgrRes.value.data.data);
      }
      if (memRes.status === 'fulfilled' && memRes.value.data?.success) {
        setMembers(memRes.value.data.data);
      }
      if (attRes.status === 'fulfilled' && attRes.value.data?.success) {
        setAttendanceLogs(attRes.value.data.data);
      }
      if (plansRes.status === 'fulfilled' && plansRes.value.data?.success && Array.isArray(plansRes.value.data.data)) {
        setAvailablePlans(plansRes.value.data.data.filter((p) => p.isActive !== false));
      }
      if (gymRes.status === 'fulfilled' && gymRes.value.data?.success) {
        const gymData = gymRes.value.data.data;
        setGymProfile(gymData);
        if (!gymData.isConfigured || !gymData.name?.trim()) {
          setShowOAuthOnboarding(true);
        } else {
          setShowOAuthOnboarding(false);
        }
        setGymForm({
          name: gymData.name || '',
          email: gymData.email || '',
          phone: gymData.phone || '',
          logo: gymData.logo || '',
          address: gymData.address || '',
          city: gymData.city || '',
          state: gymData.state || '',
          pincode: gymData.pincode || '',
          country: gymData.country || 'India',
          ownerName: gymData.ownerName || '',
          ownerPhone: gymData.ownerPhone || '',
          ownerEmail: gymData.ownerEmail || '',
        });

        localStorage.removeItem('isFirstTimeRegistration');
        setQuickSpecsForm({
          facilityType: gymData.facilityType || 'Commercial Gym & Fitness Club',
          operatingHours: gymData.operatingHours || '06:00 AM - 10:00 PM',
          supportContact: gymData.phone || '',
        });
      }
    } catch (error) {
      console.error('Failed to load owner portal data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRenewPlan = async (plan) => {
    try {
      setRenewingPlanId(plan._id || plan.id);
      const isYearly = renewCycle === 'yearly';
      const monthlyRate = Number(plan.price || plan.monthlyPrice) || 1999;
      const yearlyRate = Number(plan.yearlyPrice) || Math.round(monthlyRate * 0.8);
      const price = isYearly ? yearlyRate : monthlyRate;

      const payload = {
        planName: plan.name || plan.planName,
        maxBranches: plan.maxBranches || 1,
        maxMembers: plan.maxMembers || 500,
        billingCycle: isYearly ? 'YEARLY' : 'MONTHLY',
        price,
        planType: 'SUBSCRIPTION',
        isTrial: false,
        trialDays: 0,
      };

      const res = await gymOwnerApi.post('/api/owner/gym/select-plan', payload);
      if (res.data?.success) {
        localStorage.setItem(
          'gymSelectedPlan',
          JSON.stringify({ ...payload, activatedAt: new Date().toISOString() })
        );
        setShowRenewModal(false);
        await Swal.fire({
          title: 'Plan Activated Successfully! 🎉',
          text: `Your ${payload.planName} has been renewed and activated. All gym modules are unlocked!`,
          icon: 'success',
          confirmButtonColor: '#ff2a2a',
          background: '#10141d',
          color: '#ffffff',
        });
        loadData();
      }
    } catch (err) {
      console.error('Renew plan error:', err);
      Swal.fire({
        title: 'Renewal Failed',
        text: err.response?.data?.message || 'Could not renew plan. Please try again.',
        icon: 'error',
        confirmButtonColor: '#ff2a2a',
        background: '#10141d',
        color: '#ffffff',
      });
    } finally {
      setRenewingPlanId(null);
    }
  };

  // --- QUICK SPECS HANDLER (2-3 FIELDS) ---
  const handleSaveQuickSpecs = async (e) => {
    e.preventDefault();
    setSavingSpecs(true);
    try {
      const res = await gymOwnerApi.put('/api/owner/gym/profile', {
        facilityType: quickSpecsForm.facilityType,
        operatingHours: quickSpecsForm.operatingHours,
        phone: quickSpecsForm.supportContact || gymForm.phone,
      });

      if (res.data?.success) {
        setGymProfile(res.data.data);
        setShowQuickSpecsModal(false);
        setDismissGymAlert(true);
        Swal.fire({
          title: 'Facility Specs Saved!',
          text: 'Your gym operational specs have been updated successfully.',
          icon: 'success',
          confirmButtonColor: '#ff2a2a',
          background: '#10141d',
          color: '#fff',
        });
      }
    } catch (err) {
      Swal.fire({
        title: 'Error',
        text: err.response?.data?.message || 'Failed to update specs.',
        icon: 'error',
        background: '#10141d',
        color: '#fff',
      });
    } finally {
      setSavingSpecs(false);
    }
  };

  // --- BRANCH HANDLERS ---
  const handleOpenBranchModal = (branch = null) => {
    if (branch) {
      setEditingBranch(branch);
      setBranchForm({
        name: branch.name || '',
        email: branch.email || '',
        phone: branch.phone || '',
        address: branch.address || '',
        city: branch.city || 'Mumbai',
        state: branch.state || 'Maharashtra',
        openingTime: branch.openingTime || '06:00 AM',
        closingTime: branch.closingTime || '10:00 PM',
        capacity: branch.capacity || 300,
        managerId: branch.managerId || '',
      });
    } else {
      setEditingBranch(null);
      setBranchForm({
        name: '',
        email: '',
        phone: '',
        address: '',
        city: 'Mumbai',
        state: 'Maharashtra',
        openingTime: '06:00 AM',
        closingTime: '10:00 PM',
        capacity: 300,
        managerId: '',
      });
    }
    setShowBranchModal(true);
  };

  const handleSaveBranch = async (e) => {
    e.preventDefault();
    try {
      if (editingBranch) {
        const res = await gymOwnerApi.put(`/api/owner/branches/${editingBranch._id}`, branchForm);
        if (res.data?.success) {
          Swal.fire({ title: 'Success', text: 'Branch updated successfully!', icon: 'success', background: '#10141d', color: '#fff' });
        }
      } else {
        const res = await gymOwnerApi.post('/api/owner/branches', branchForm);
        if (res.data?.success) {
          Swal.fire({ title: 'Success', text: 'New branch created successfully!', icon: 'success', background: '#10141d', color: '#fff' });
        }
      }
      setShowBranchModal(false);
      loadData();
    } catch (err) {
      Swal.fire({
        title: 'Error',
        text: err.response?.data?.message || 'Failed to save branch.',
        icon: 'error',
        background: '#10141d',
        color: '#fff',
      });
    }
  };

  const handleDeleteBranch = async (branchId) => {
    const confirm = await Swal.fire({
      title: 'Delete Branch?',
      text: 'Are you sure you want to remove this branch?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ff2a2a',
      background: '#10141d',
      color: '#fff',
    });
    if (confirm.isConfirmed) {
      try {
        await gymOwnerApi.delete(`/api/owner/branches/${branchId}`);
        Swal.fire({ title: 'Deleted', text: 'Branch deleted.', icon: 'success', background: '#10141d', color: '#fff' });
        loadData();
      } catch (err) {
        Swal.fire({ title: 'Error', text: 'Failed to delete branch.', icon: 'error', background: '#10141d', color: '#fff' });
      }
    }
  };

  // --- BRANCH MANAGER HANDLERS ---
  const handleOpenManagerModal = (mgr = null) => {
    if (mgr) {
      setEditingManager(mgr);
      setManagerForm({
        name: mgr.name || '',
        email: mgr.email || '',
        password: '',
        phone: mgr.phone || '',
        branchId: mgr.branchId || '',
      });
    } else {
      setEditingManager(null);
      setManagerForm({
        name: '',
        email: '',
        password: '',
        phone: '',
        branchId: '',
      });
    }
    setShowManagerModal(true);
  };

  const handleSaveManager = async (e) => {
    e.preventDefault();
    try {
      if (editingManager) {
        const res = await gymOwnerApi.put(`/api/owner/branch-managers/${editingManager._id}`, managerForm);
        if (res.data?.success) {
          Swal.fire({ title: 'Updated', text: 'Branch Manager updated!', icon: 'success', background: '#10141d', color: '#fff' });
        }
      } else {
        const res = await gymOwnerApi.post('/api/owner/branch-managers', managerForm);
        if (res.data?.success) {
          Swal.fire({ title: 'Created', text: 'Branch Manager created successfully!', icon: 'success', background: '#10141d', color: '#fff' });
        }
      }
      setShowManagerModal(false);
      loadData();
    } catch (err) {
      Swal.fire({
        title: 'Error',
        text: err.response?.data?.message || 'Failed to save branch manager.',
        icon: 'error',
        background: '#10141d',
        color: '#fff',
      });
    }
  };

  const handleToggleManagerStatus = async (mgrId) => {
    try {
      const res = await gymOwnerApi.patch(`/api/owner/branch-managers/${mgrId}/status`);
      if (res.data?.success) {
        Swal.fire({ title: 'Status Changed', text: res.data.message, icon: 'info', background: '#10141d', color: '#fff', timer: 1500 });
        loadData();
      }
    } catch (err) {
      Swal.fire({ title: 'Error', text: 'Failed to toggle manager status.', icon: 'error', background: '#10141d', color: '#fff' });
    }
  };

  const handleDeleteManager = async (mgrId) => {
    const confirm = await Swal.fire({
      title: 'Delete Branch Manager?',
      text: 'Remove this branch manager account?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ff2a2a',
      background: '#10141d',
      color: '#fff',
    });
    if (confirm.isConfirmed) {
      try {
        await gymOwnerApi.delete(`/api/owner/branch-managers/${mgrId}`);
        Swal.fire({ title: 'Deleted', text: 'Branch Manager deleted.', icon: 'success', background: '#10141d', color: '#fff' });
        loadData();
      } catch (err) {
        Swal.fire({ title: 'Error', text: 'Failed to delete manager.', icon: 'error', background: '#10141d', color: '#fff' });
      }
    }
  };

  // --- MEMBER HANDLERS ---
  const handleOpenMemberModal = (member = null) => {
    if (member) {
      setEditingMember(member);
      setMemberForm({
        name: member.name || '',
        email: member.email || '',
        phone: member.phone || '',
        gender: member.gender || 'MALE',
        branchId: member.branchId || '',
        planType: member.planType || 'MONTHLY',
        amountPaid: member.amountPaid || 50,
        rfidTag: member.rfidTag || '',
        emergencyContact: member.emergencyContact || '',
        durationDays: 30,
      });
    } else {
      setEditingMember(null);
      setMemberForm({
        name: '',
        email: '',
        phone: '',
        gender: 'MALE',
        branchId: branches[0]?._id || '',
        planType: 'MONTHLY',
        amountPaid: 50,
        rfidTag: `RFID-${Math.floor(100000 + Math.random() * 900000)}`,
        emergencyContact: '',
        durationDays: 30,
      });
    }
    setShowMemberModal(true);
  };

  const handleSaveMember = async (e) => {
    e.preventDefault();
    try {
      if (editingMember) {
        const res = await gymOwnerApi.put(`/api/owner/members/${editingMember._id}`, memberForm);
        if (res.data?.success) {
          Swal.fire({ title: 'Updated', text: 'Member details updated!', icon: 'success', background: '#10141d', color: '#fff' });
        }
      } else {
        const res = await gymOwnerApi.post('/api/owner/members', memberForm);
        if (res.data?.success) {
          Swal.fire({ title: 'Registered', text: 'New member registered!', icon: 'success', background: '#10141d', color: '#fff' });
        }
      }
      setShowMemberModal(false);
      loadData();
    } catch (err) {
      Swal.fire({
        title: 'Error',
        text: err.response?.data?.message || 'Failed to save member.',
        icon: 'error',
        background: '#10141d',
        color: '#fff',
      });
    }
  };

  const handleMemberCheckIn = async (memberId, memberName) => {
    try {
      const res = await gymOwnerApi.post(`/api/owner/members/${memberId}/checkin`);
      if (res.data?.success) {
        Swal.fire({
          title: '⚡ Gate RFID Granted',
          text: `Attendance verified for ${memberName}!`,
          icon: 'success',
          background: '#10141d',
          color: '#fff',
          timer: 2000,
        });
        loadData();
      }
    } catch (err) {
      Swal.fire({ title: 'Check-In Failed', text: 'Gate turnstile connection error.', icon: 'error', background: '#10141d', color: '#fff' });
    }
  };

  const handleDeleteMember = async (memberId) => {
    const confirm = await Swal.fire({
      title: 'Delete Member?',
      text: 'Remove member record?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ff2a2a',
      background: '#10141d',
      color: '#fff',
    });
    if (confirm.isConfirmed) {
      try {
        await gymOwnerApi.delete(`/api/owner/members/${memberId}`);
        Swal.fire({ title: 'Deleted', text: 'Member record removed.', icon: 'success', background: '#10141d', color: '#fff' });
        loadData();
      } catch (err) {
        Swal.fire({ title: 'Error', text: 'Failed to delete member.', icon: 'error', background: '#10141d', color: '#fff' });
      }
    }
  };

  // --- GYM PROFILE HANDLER ---
  const handleSaveGymProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await gymOwnerApi.put('/api/owner/gym/profile', gymForm);
      if (res.data?.success) {
        Swal.fire({ title: 'Saved!', text: 'Gym profile updated successfully.', icon: 'success', background: '#10141d', color: '#fff' });
        loadData();
      }
    } catch (err) {
      Swal.fire({ title: 'Error', text: 'Failed to update gym profile.', icon: 'error', background: '#10141d', color: '#fff' });
    }
  };

  // Navigation Items
  const menuItems = [
    { id: 'Overview', label: 'Franchise Overview', icon: LayoutDashboard },
    { id: 'Branches', label: 'Branches', icon: GitBranch, count: branches.length },
    { id: 'BranchManagers', label: 'Branch Managers', icon: UserCheck, count: managers.length },
    { id: 'Members', label: 'Members Directory', icon: Users, count: members.length },
    { id: 'Attendance', label: 'Live RFID Attendance', icon: CalendarCheck2 },
    { id: 'Settings', label: 'Gym & Settings', icon: Settings },
  ];

  // Filtered Members
  const filteredMembers = members.filter((m) => {
    const matchSearch =
      m.name?.toLowerCase().includes(memberSearch.toLowerCase()) ||
      m.phone?.includes(memberSearch) ||
      m.email?.toLowerCase().includes(memberSearch.toLowerCase()) ||
      m.rfidTag?.toLowerCase().includes(memberSearch.toLowerCase());
    const matchBranch = !memberBranchFilter || m.branchId === memberBranchFilter;
    return matchSearch && matchBranch;
  });

  // Filtered Attendance
  const filteredAttendance = attendanceLogs.filter((a) => {
    return !attendanceBranchFilter || a.branchId === attendanceBranchFilter;
  });

  const savedPlan = (() => {
    try {
      return JSON.parse(localStorage.getItem('gymSelectedPlan')) || null;
    } catch (e) {
      return null;
    }
  })();

  const activePlanName = gymProfile?.planName || savedPlan?.planName || 'Growth Pro';
  const isTrial = Boolean(gymProfile?.isTrial) || gymProfile?.planType === 'TRIAL' || Boolean(gymProfile?.planName?.toLowerCase().includes('trial'));
  const isExpired = Boolean(gymProfile?.isExpired) || gymProfile?.subscriptionStatus === 'EXPIRED';
  const daysLeft = typeof gymProfile?.daysLeft === 'number' ? gymProfile.daysLeft : 7;
  const trialEndDateStr = gymProfile?.planEndDate
    ? new Date(gymProfile.planEndDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : '7 Days Access';

  const paidAvailablePlans = availablePlans.filter(
    (p) => !p.isTrial && p.planType !== 'TRIAL' && (Number(p.price || p.monthlyPrice) > 0)
  );
  const displayRenewalPlans = paidAvailablePlans.length > 0 ? paidAvailablePlans : FALLBACK_PLANS;

  const metrics = dashboardData?.metrics || {
    totalBranches: branches.length,
    activeBranches: branches.filter((b) => b.status === 'ACTIVE').length,
    totalManagers: managers.length,
    totalMembers: members.length,
    activeMembers: members.filter((m) => m.status === 'ACTIVE').length,
    todayCheckIns: attendanceLogs.length,
    monthlyRevenue: 12450,
    maxBranches: gymProfile?.maxBranches || savedPlan?.maxBranches || 5,
    maxMembers: gymProfile?.maxMembers || savedPlan?.maxMembers || 1500,
  };

  return (
    <div className="dashboard-layout">
      {/* Sidebar Navigation */}
      <aside className="dashboard-sidebar d-none d-lg-flex">
        <div className="sidebar-brand">
          <DynamicLogo size="medium" subtitle="OWNER WORKSPACE" />
        </div>

        <div className="sidebar-user-preview">
          <div className="user-avatar-small">
            {user?.name ? user.name.slice(0, 2).toUpperCase() : 'RK'}
          </div>
          <div className="user-meta-small">
            <p className="user-name-small">{user?.name || 'Franchise Owner'}</p>
            <div className="d-flex align-items-center gap-1 mt-1 flex-wrap">
              <span className="user-role-badge">GYM OWNER</span>
              <button
                type="button"
                onClick={() => setShowRenewModal(true)}
                className={`badge border-0 ${
                  isExpired
                    ? 'bg-danger text-white'
                    : isTrial
                    ? 'bg-warning text-dark fw-bold'
                    : 'bg-danger text-white'
                }`}
                style={{ fontSize: '0.65rem', padding: '3px 8px', letterSpacing: '0.04em', cursor: 'pointer' }}
                title={isExpired ? 'Trial Expired - Renew Plan' : isTrial ? `${daysLeft} Days Free Trial Left` : 'Active Subscription'}
              >
                {isExpired ? '🔒 EXPIRED (RENEW)' : isTrial ? `⚡ TRIAL (${daysLeft}d)` : activePlanName}
              </button>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <p className="nav-group-title">FRANCHISE MANAGEMENT</p>
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
                onClick={() => setActiveTab(item.id)}
              >
                <Icon size={18} className="nav-icon" />
                <span>{item.label}</span>
                {item.count !== undefined && (
                  <span className="badge badge-secondary ms-auto" style={{ fontSize: '0.7rem' }}>
                    {item.count}
                  </span>
                )}
                {isActive && <ChevronRight size={16} className="ms-2" />}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <button onClick={handleLogout} className="sidebar-logout-btn" id="logout-btn">
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileDrawerOpen && (
        <div
          className="d-lg-none position-fixed top-0 start-0 w-100 h-100 z-3"
          style={{ backgroundColor: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)' }}
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div
            className="position-absolute top-0 start-0 h-100 d-flex flex-column p-3"
            style={{ width: 'min(300px, 85vw)', backgroundColor: '#0d1117', borderRight: '1px solid rgba(255,255,255,0.1)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="d-flex align-items-center justify-content-between mb-4 pb-3 border-bottom border-dark">
              <DynamicLogo size="small" subtitle="OWNER WORKSPACE" />
              <button className="btn text-white p-1" onClick={() => setMobileDrawerOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <nav className="d-flex flex-column gap-1 flex-grow-1 overflow-auto">
              {menuItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileDrawerOpen(false);
                    }}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                    {item.count !== undefined && (
                      <span className="badge badge-secondary ms-auto" style={{ fontSize: '0.7rem' }}>
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="pt-3 border-top border-dark mt-auto">
              <button onClick={handleLogout} className="sidebar-logout-btn">
                <LogOut size={16} />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content View */}
      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="d-flex align-items-center gap-3">
            <button className="btn text-white d-lg-none p-1" onClick={() => setMobileDrawerOpen(true)}>
              <Menu size={22} />
            </button>
            <div>
              <h2 className="page-heading">{menuItems.find((m) => m.id === activeTab)?.label || activeTab}</h2>
              <p className="page-subheading">
                Gym: <strong className="text-white">{gymProfile?.name || 'Ro-Fitness'}</strong> • Plan:{' '}
                {isExpired ? (
                  <span className="badge bg-danger text-white" style={{ fontSize: '0.75rem' }}>
                    🔒 LOCKED (TRIAL EXPIRED)
                  </span>
                ) : isTrial ? (
                  <span className="badge bg-warning text-dark fw-bold" style={{ fontSize: '0.75rem' }}>
                    ⚡ 7-Days Free Trial ({daysLeft} Days Left)
                  </span>
                ) : (
                  <span className="highlight-badge">{gymProfile?.planName || 'Franchise Growth Pro'}</span>
                )}
              </p>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className={`btn btn-sm d-flex align-items-center gap-1 ${
                isExpired
                  ? 'btn-danger fw-bold'
                  : isTrial
                  ? 'btn-warning text-dark fw-bold'
                  : 'btn-outline-secondary text-white border-dark'
              }`}
              onClick={() => setShowRenewModal(true)}
              title="Renew or Upgrade Gym Subscription Plan"
            >
              <CreditCard size={14} />
              <span className="d-none d-sm-inline">
                {isExpired ? 'Renew Plan (Expired)' : isTrial ? `Renew Plan (${daysLeft}d)` : 'Renew Plan'}
              </span>
            </button>

            <button
              className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-2 text-white border-dark"
              onClick={loadData}
              title="Refresh Workspace"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              <span className="d-none d-sm-inline">Sync</span>
            </button>

            <div className="user-profile-pill">
              <div className="user-avatar-circle">
                {user?.name ? user.name[0].toUpperCase() : 'O'}
              </div>
              <div className="user-profile-details">
                <span className="user-profile-name">{user?.name || 'Owner'}</span>
                <span className="user-profile-email">{user?.email || 'owner@gym.com'}</span>
              </div>
            </div>
          </div>
        </header>

        <div className="dashboard-body">
          {/* Non-intrusive Quick Gym Details Alert (2-3 extra optional fields) */}
          {!dismissGymAlert && (!gymProfile?.facilityType || !gymProfile?.operatingHours) && (
            <div
              className="d-flex flex-wrap align-items-center justify-content-between p-3 mb-4 rounded-3"
              style={{
                background: 'linear-gradient(90deg, rgba(255, 42, 42, 0.12) 0%, rgba(20, 24, 36, 0.95) 100%)',
                border: '1px solid rgba(255, 42, 42, 0.35)',
                boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
              }}
            >
              <div className="d-flex align-items-center gap-3">
                <div
                  className="rounded-2 p-2 d-flex align-items-center justify-content-center flex-shrink-0"
                  style={{ background: 'rgba(255, 42, 42, 0.2)', border: '1px solid rgba(255, 42, 42, 0.4)' }}
                >
                  <Building2 size={20} className="text-red" />
                </div>
                <div>
                  <h6 className="m-0 fw-bold text-white fs-6">Complete Facility Details (2-3 Extra Specs)</h6>
                  <p className="m-0 text-silver small" style={{ fontSize: '0.8rem' }}>
                    Add your Facility Type & Operating Hours to personalize member passes, receipts, and invoices.
                  </p>
                </div>
              </div>
              <div className="d-flex align-items-center gap-2 mt-2 mt-sm-0">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-light px-3 py-1 fw-semibold"
                  style={{ fontSize: '0.8rem', borderRadius: '6px' }}
                  onClick={() => setShowQuickSpecsModal(true)}
                >
                  Update Specs
                </button>
                <button
                  type="button"
                  className="btn text-muted p-1 border-0"
                  onClick={() => setDismissGymAlert(true)}
                  title="Dismiss Alert"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
          )}

          {/* 7-Days Free Trial Active Countdown Banner */}
          {isTrial && !isExpired && (
            <div
              className="d-flex flex-wrap align-items-center justify-content-between p-3 mb-4 rounded-3"
              style={{
                background: 'linear-gradient(90deg, rgba(234, 179, 8, 0.14) 0%, rgba(20, 24, 36, 0.95) 100%)',
                border: '1px solid rgba(234, 179, 8, 0.45)',
                boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
              }}
            >
              <div className="d-flex align-items-center gap-3">
                <div
                  className="rounded-2 p-2 d-flex align-items-center justify-content-center flex-shrink-0"
                  style={{ background: 'rgba(234, 179, 8, 0.2)', border: '1px solid rgba(234, 179, 8, 0.5)' }}
                >
                  <Zap size={22} className="text-warning" />
                </div>
                <div>
                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    <h6 className="m-0 fw-bold text-white fs-6">7-Days Free Trial Active</h6>
                    <span className="badge bg-warning text-dark fw-bold" style={{ fontSize: '0.75rem' }}>
                      ⚡ {daysLeft} Days Remaining
                    </span>
                  </div>
                  <p className="m-0 text-silver small" style={{ fontSize: '0.82rem' }}>
                    Valid until <strong>{trialEndDateStr}</strong>. All modules (Branches, Members, RFID Gates) are active.
                  </p>
                </div>
              </div>
              <div className="d-flex align-items-center gap-2 mt-2 mt-sm-0">
                  <button
                    type="button"
                    className="btn btn-sm btn-warning text-dark px-3 py-1 fw-bold d-flex align-items-center gap-1"
                    style={{ fontSize: '0.82rem', borderRadius: '6px' }}
                    onClick={() => setShowRenewModal(true)}
                  >
                    <span>Upgrade / Renew Plan</span>
                  </button>
              </div>
            </div>
          )}

          {/* =================== LOCKED SCREEN WHEN TRIAL / SUBSCRIPTION IS EXPIRED =================== */}
          {isExpired ? (
            <div
              className="p-4 p-md-5 my-2 rounded-4 text-center"
              style={{
                background: 'linear-gradient(180deg, rgba(255, 42, 42, 0.08) 0%, rgba(13, 17, 23, 0.98) 100%)',
                border: '1px solid rgba(255, 42, 42, 0.4)',
                boxShadow: '0 12px 40px rgba(0, 0, 0, 0.7)',
              }}
            >
              <div
                className="rounded-circle mx-auto mb-3 d-flex align-items-center justify-content-center"
                style={{
                  width: '80px',
                  height: '80px',
                  background: 'rgba(255, 42, 42, 0.15)',
                  border: '2px solid #ff2a2a',
                  boxShadow: '0 0 30px rgba(255, 42, 42, 0.35)',
                }}
              >
                <Lock size={38} className="text-red" />
              </div>

              <span className="badge bg-danger text-white px-3 py-1 mb-2" style={{ letterSpacing: '0.08em', fontSize: '0.75rem' }}>
                ACCESS LOCKED • 7 DAYS FREE TRIAL EXPIRED
              </span>

              <h2 className="font-hero fw-bold text-white mb-2" style={{ fontSize: '2.2rem' }}>
                YOUR FREE TRIAL PERIOD HAS EXPIRED
              </h2>

              <p className="text-silver mx-auto mb-4" style={{ maxWidth: '680px', fontSize: '0.95rem', lineHeight: '1.6' }}>
                Aapka 7 Days Free Demo period complete ho gaya hai. Abhi sare gym modules (Branches, Members Directory, Biometric / RFID Attendance, Staff Management) locked hain. Apni gym seamlessly continue manage karne ke liye kripya apna subscription plan renew ya activate karein.
              </p>

              {/* Cycle Toggle */}
              <div className="d-flex justify-content-center align-items-center gap-3 mb-4">
                <span className={renewCycle === 'monthly' ? 'text-white fw-bold' : 'text-muted'}>Monthly Billing</span>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary px-3 py-1 text-white border-dark"
                  onClick={() => setRenewCycle((prev) => (prev === 'monthly' ? 'yearly' : 'monthly'))}
                >
                  Switch to {renewCycle === 'monthly' ? 'Annual (20% OFF)' : 'Monthly'}
                </button>
                <span className={renewCycle === 'yearly' ? 'text-warning fw-bold' : 'text-muted'}>
                  Annual (Save 20%)
                </span>
              </div>

              {/* Renewal Plans Cards */}
              <div className="row g-4 text-start justify-content-center">
                {displayRenewalPlans.map((plan) => {
                  const isYearly = renewCycle === 'yearly';
                  const monthlyRate = Number(plan.price || plan.monthlyPrice) || 1999;
                  const yearlyRate = Number(plan.yearlyPrice) || Math.round(monthlyRate * 0.8);
                  const price = isYearly ? yearlyRate : monthlyRate;
                  const isPopular =
                    plan.isPopular ||
                    plan.name?.toLowerCase().includes('growth') ||
                    plan.name?.toLowerCase().includes('pro');

                  return (
                    <div key={plan._id || plan.id} className="col-12 col-md-6 col-lg-4">
                      <div
                        className="p-4 rounded-3 h-100 d-flex flex-column"
                        style={{
                          backgroundColor: '#10141d',
                          border: isPopular ? '2px solid #ff2a2a' : '1px solid rgba(255, 255, 255, 0.1)',
                          boxShadow: isPopular ? '0 0 25px rgba(255,42,42,0.25)' : 'none',
                          position: 'relative',
                        }}
                      >
                        {isPopular && (
                          <div
                            className="position-absolute top-0 start-50 translate-middle badge bg-danger text-white px-3 py-1"
                            style={{ fontSize: '0.72rem', letterSpacing: '0.06em' }}
                          >
                            RECOMMENDED
                          </div>
                        )}
                        <h4 className="font-hero text-white mb-1">{plan.name}</h4>
                        <p className="text-muted small mb-3">
                          {plan.description || plan.tagline || 'Comprehensive gym management system'}
                        </p>

                        <div className="mb-3">
                          <span className="font-hero text-white fw-bold" style={{ fontSize: '2.2rem' }}>
                            ₹{price}
                          </span>
                          <span className="text-muted small"> / month</span>
                        </div>

                        <div className="py-2 border-top border-bottom border-dark mb-3">
                          <div className="d-flex justify-content-between text-silver small mb-1">
                            <span>Branch Locations:</span>
                            <strong className="text-white">
                              {plan.maxBranches >= 999 ? 'Unlimited' : plan.maxBranches}
                            </strong>
                          </div>
                          <div className="d-flex justify-content-between text-silver small">
                            <span>Member Capacity:</span>
                            <strong className="text-white">
                              {plan.maxMembers >= 99999 ? 'Unlimited' : plan.maxMembers}
                            </strong>
                          </div>
                        </div>

                        <ul className="list-unstyled d-flex flex-column gap-2 mb-4 flex-grow-1">
                          {(plan.features || [
                            'Full Module Access',
                            'Turnstile Gate RFID Cloud Sync',
                            'WhatsApp Automated Invoicing',
                            'Staff & Trainer Logs',
                          ])
                            .slice(0, 5)
                            .map((f, i) => (
                              <li key={i} className="d-flex align-items-center gap-2 text-silver small">
                                <CheckCircle2 size={15} className="text-success flex-shrink-0" />
                                <span>{f}</span>
                              </li>
                            ))}
                        </ul>

                        <button
                          type="button"
                          className={isPopular ? 'btn-red w-100 py-2' : 'btn btn-outline-light w-100 py-2 fw-semibold'}
                          disabled={renewingPlanId === (plan._id || plan.id)}
                          onClick={() => handleRenewPlan(plan)}
                        >
                          {renewingPlanId === (plan._id || plan.id) ? (
                            <span className="d-flex align-items-center justify-content-center gap-2">
                              <Loader2 className="animate-spin" size={16} /> Renewing...
                            </span>
                          ) : (
                            <span>⚡ Renew & Unlock All Modules</span>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <>
              {/* =================== TAB 1: OVERVIEW =================== */}
              {activeTab === 'Overview' && (
            <div>
              {/* Metric Stat Cards */}
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-header">
                    <span className="stat-title">Total Branches</span>
                    <div className="stat-icon-wrapper red">
                      <GitBranch size={18} />
                    </div>
                  </div>
                  <div className="stat-value">{metrics.totalBranches} <span className="fs-6 text-muted font-sans fw-normal">/ {metrics.maxBranches}</span></div>
                  <div className="d-flex align-items-center gap-1 text-success" style={{ fontSize: '0.78rem' }}>
                    <TrendingUp size={13} />
                    <span>{metrics.activeBranches} Active Locations</span>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-header">
                    <span className="stat-title">Branch Managers</span>
                    <div className="stat-icon-wrapper amber">
                      <UserCheck size={18} />
                    </div>
                  </div>
                  <div className="stat-value">{metrics.totalManagers}</div>
                  <div className="d-flex align-items-center gap-1 text-info" style={{ fontSize: '0.78rem' }}>
                    <Shield size={13} />
                    <span>Authorized Branch Leads</span>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-header">
                    <span className="stat-title">Registered Members</span>
                    <div className="stat-icon-wrapper emerald">
                      <Users size={18} />
                    </div>
                  </div>
                  <div className="stat-value">{metrics.totalMembers}</div>
                  <div className="d-flex align-items-center gap-1 text-success" style={{ fontSize: '0.78rem' }}>
                    <CheckCircle2 size={13} />
                    <span>{metrics.activeMembers} Active Subscriptions</span>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-header">
                    <span className="stat-title">Today's RFID Check-Ins</span>
                    <div className="stat-icon-wrapper cyan">
                      <CalendarCheck2 size={18} />
                    </div>
                  </div>
                  <div className="stat-value">{metrics.todayCheckIns}</div>
                  <div className="d-flex align-items-center gap-1 text-warning" style={{ fontSize: '0.78rem' }}>
                    <Activity size={13} />
                    <span>Sub-second IoT Attendance</span>
                  </div>
                </div>
              </div>

              {/* Quick Actions & Branch Capacity Overview */}
              <div className="row g-4 mb-4">
                <div className="col-12 col-lg-8">
                  <div className="content-card h-100">
                    <div className="card-header-clean">
                      <div>
                        <h3 className="card-title">Gym Branches Performance</h3>
                        <p className="text-muted" style={{ fontSize: '0.82rem' }}>Capacity & Branch Manager assignment status</p>
                      </div>
                      <button className="btn-primary-sm" onClick={() => handleOpenBranchModal()}>
                        <Plus size={15} />
                        <span>Add Branch</span>
                      </button>
                    </div>

                    {branches.length > 0 ? (
                      <div className="table-responsive">
                        <table className="custom-table">
                          <thead>
                            <tr>
                              <th>Branch Name</th>
                              <th>City / Location</th>
                              <th>Branch Manager</th>
                              <th>Members</th>
                              <th>Status</th>
                              <th className="text-end">Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {branches.map((b) => (
                              <tr key={b._id}>
                                <td>
                                  <strong className="text-white">{b.name}</strong>
                                </td>
                                <td>
                                  <span className="text-muted"><MapPin size={13} className="text-red me-1 inline" />{b.city}, {b.state}</span>
                                </td>
                                <td>
                                  <span className="badge badge-owner">{b.managerName || 'Unassigned'}</span>
                                </td>
                                <td>
                                  <span className="fw-bold">{b.memberCount || 0}</span> / {b.capacity || 300}
                                </td>
                                <td>
                                  <span className={`badge ${b.status === 'ACTIVE' ? 'badge-success' : 'badge-danger'}`}>
                                    {b.status}
                                  </span>
                                </td>
                                <td className="text-end">
                                  <button
                                    className="btn btn-outline-secondary btn-sm p-1 px-2 border-dark text-white me-1"
                                    onClick={() => handleOpenBranchModal(b)}
                                  >
                                    <Edit2 size={13} />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="text-center py-5 text-muted">
                        <GitBranch size={40} className="mb-2 text-red" />
                        <p className="mb-3">No branches created yet for your gym.</p>
                        <button className="btn-red" onClick={() => handleOpenBranchModal()}>
                          <Plus size={16} /> Create Your First Branch
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="col-12 col-lg-4">
                  <div className="content-card h-100">
                    <div className="card-header-clean">
                      <div>
                        <h3 className="card-title">Quick Actions</h3>
                        <p className="text-muted" style={{ fontSize: '0.82rem' }}>Administrative tools</p>
                      </div>
                    </div>

                    <div className="d-flex flex-column gap-3">
                      <button
                        className="p-3 rounded text-start border d-flex align-items-center gap-3 bg-dark border-dark text-white hover-glow"
                        onClick={() => handleOpenManagerModal()}
                      >
                        <div className="stat-icon-wrapper amber m-0">
                          <UserPlus size={18} />
                        </div>
                        <div>
                          <strong className="d-block text-white" style={{ fontSize: '0.92rem' }}>Create Branch Manager</strong>
                          <span className="text-muted" style={{ fontSize: '0.78rem' }}>Delegate location authority</span>
                        </div>
                      </button>

                      <button
                        className="p-3 rounded text-start border d-flex align-items-center gap-3 bg-dark border-dark text-white hover-glow"
                        onClick={() => handleOpenMemberModal()}
                      >
                        <div className="stat-icon-wrapper emerald m-0">
                          <Users size={18} />
                        </div>
                        <div>
                          <strong className="d-block text-white" style={{ fontSize: '0.92rem' }}>Register New Member</strong>
                          <span className="text-muted" style={{ fontSize: '0.78rem' }}>Assign RFID pass & plan</span>
                        </div>
                      </button>

                      <button
                        className="p-3 rounded text-start border d-flex align-items-center gap-3 bg-dark border-dark text-white hover-glow"
                        onClick={() => setActiveTab('Attendance')}
                      >
                        <div className="stat-icon-wrapper cyan m-0">
                          <Radio size={18} />
                        </div>
                        <div>
                          <strong className="d-block text-white" style={{ fontSize: '0.92rem' }}>RFID Gate Telemetry</strong>
                          <span className="text-muted" style={{ fontSize: '0.78rem' }}>Live check-ins stream</span>
                        </div>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Live Attendance Feed */}
              <div className="content-card">
                <div className="card-header-clean">
                  <div>
                    <h3 className="card-title">Recent Gate Entries & Check-Ins</h3>
                    <p className="text-muted" style={{ fontSize: '0.82rem' }}>Live RFID gate entries across all your branches</p>
                  </div>
                  <span className="badge badge-success">Telemetry Live</span>
                </div>

                {attendanceLogs.length > 0 ? (
                  <div className="activity-list">
                    {attendanceLogs.slice(0, 6).map((log) => (
                      <div key={log._id} className="activity-item">
                        <div className="avatar-circle">
                          {log.memberName ? log.memberName.slice(0, 2).toUpperCase() : 'M'}
                        </div>
                        <div className="activity-info">
                          <p className="activity-title">
                            <strong>{log.memberName}</strong> checked in at <strong>{log.branchName}</strong>
                          </p>
                          <span className="activity-time">
                            {new Date(log.timestamp).toLocaleTimeString()} • {log.type}
                          </span>
                        </div>
                        <span className={`badge ${log.status === 'GRANTED' ? 'badge-success' : 'badge-danger'}`}>
                          {log.status}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-4 text-muted">No gate check-in activity recorded today yet.</div>
                )}
              </div>
            </div>
          )}

          {/* =================== TAB 2: BRANCHES =================== */}
          {activeTab === 'Branches' && (
            <div className="content-card">
              <div className="card-header-clean">
                <div>
                  <h3 className="card-title">Manage Branches ({branches.length} / {metrics.maxBranches})</h3>
                  <p className="text-muted" style={{ fontSize: '0.82rem' }}>Add and manage gym facilities under your franchise</p>
                </div>
                <button className="btn-red" onClick={() => handleOpenBranchModal()}>
                  <Plus size={16} />
                  <span>Add Branch</span>
                </button>
              </div>

              {branches.length > 0 ? (
                <div className="row g-4">
                  {branches.map((b) => (
                    <div key={b._id} className="col-12 col-md-6 col-lg-4">
                      <div className="stat-card h-100 position-relative p-4">
                        <div className="d-flex justify-content-between align-items-start mb-2">
                          <span className={`badge ${b.status === 'ACTIVE' ? 'badge-success' : 'badge-danger'}`}>
                            {b.status}
                          </span>
                          <div className="d-flex gap-1">
                            <button
                              className="btn btn-outline-secondary btn-sm p-1 border-dark text-white"
                              onClick={() => handleOpenBranchModal(b)}
                              title="Edit Branch"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              className="btn btn-outline-danger btn-sm p-1 border-0 text-red"
                              onClick={() => handleDeleteBranch(b._id)}
                              title="Delete Branch"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        <h4 className="font-hero fs-4 text-white mb-1">{b.name}</h4>
                        <p className="text-muted mb-3" style={{ fontSize: '0.85rem' }}>
                          <MapPin size={13} className="text-red me-1 inline" /> {b.address || 'Address not set'}, {b.city}, {b.state}
                        </p>

                        <div className="info-grid-list mb-3">
                          <div className="info-item">
                            <span className="info-label">Branch Manager</span>
                            <span className="info-value text-red">{b.managerName || 'Unassigned'}</span>
                          </div>
                          <div className="info-item">
                            <span className="info-label">Members Enrolled</span>
                            <span className="info-value">{b.memberCount || 0} / {b.capacity || 300}</span>
                          </div>
                          <div className="info-item">
                            <span className="info-label">Hours</span>
                            <span className="info-value">{b.openingTime} - {b.closingTime}</span>
                          </div>
                          {b.phone && (
                            <div className="info-item">
                              <span className="info-label">Phone</span>
                              <span className="info-value">{b.phone}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-5 text-muted">
                  <GitBranch size={48} className="mb-3 text-red" />
                  <h4>No Branches Found</h4>
                  <p>Click "Add Branch" above to create your first gym branch location.</p>
                </div>
              )}
            </div>
          )}

          {/* =================== TAB 3: BRANCH MANAGERS =================== */}
          {activeTab === 'BranchManagers' && (
            <div className="content-card">
              <div className="card-header-clean">
                <div>
                  <h3 className="card-title">Branch Managers Administration</h3>
                  <p className="text-muted" style={{ fontSize: '0.82rem' }}>
                    Create and manage authorized branch leads for your gym facilities
                  </p>
                </div>
                <button className="btn-red" onClick={() => handleOpenManagerModal()}>
                  <UserPlus size={16} />
                  <span>Create Branch Manager</span>
                </button>
              </div>

              {managers.length > 0 ? (
                <div className="table-responsive">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Manager Name</th>
                        <th>Email</th>
                        <th>Phone</th>
                        <th>Assigned Branch</th>
                        <th>Status</th>
                        <th className="text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {managers.map((m) => (
                        <tr key={m._id}>
                          <td>
                            <div className="d-flex align-items-center gap-2">
                              <div className="user-avatar-circle" style={{ width: '32px', height: '32px' }}>
                                {m.name ? m.name[0].toUpperCase() : 'M'}
                              </div>
                              <strong className="text-white">{m.name}</strong>
                            </div>
                          </td>
                          <td className="text-silver">{m.email}</td>
                          <td className="text-muted">{m.phone || 'N/A'}</td>
                          <td>
                            {m.branchId && m.branchName && m.branchName !== 'All Branches' ? (
                              <span className="badge badge-owner">
                                <GitBranch size={12} className="me-1 inline" /> {m.branchName}
                              </span>
                            ) : (
                              <span className="badge bg-secondary bg-opacity-25 text-secondary border border-secondary border-opacity-25">
                                Unassigned
                              </span>
                            )}
                          </td>
                          <td>
                            <button
                              className={`badge border-0 cursor-pointer ${m.status === 'ACTIVE' ? 'badge-success' : 'badge-danger'}`}
                              onClick={() => handleToggleManagerStatus(m._id)}
                              title="Click to toggle status"
                            >
                              {m.status}
                            </button>
                          </td>
                          <td className="text-end">
                            <button
                              className="btn btn-outline-secondary btn-sm p-1 px-2 border-dark text-white me-1"
                              onClick={() => handleOpenManagerModal(m)}
                              title="Edit Manager"
                            >
                              <Edit2 size={13} />
                            </button>
                            <button
                              className="btn btn-outline-danger btn-sm p-1 px-2 border-0 text-red"
                              onClick={() => handleDeleteManager(m._id)}
                              title="Delete Manager"
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-5 text-muted">
                  <UserCheck size={48} className="mb-3 text-red" />
                  <h4>No Branch Managers Created</h4>
                  <p>Create branch manager accounts so they can login and oversee daily branch operations.</p>
                  <button className="btn-red mt-2" onClick={() => handleOpenManagerModal()}>
                    <UserPlus size={16} /> Create First Branch Manager
                  </button>
                </div>
              )}
            </div>
          )}

          {/* =================== TAB 4: MEMBERS DIRECTORY =================== */}
          {activeTab === 'Members' && (
            <div className="content-card">
              <div className="card-header-clean">
                <div>
                  <h3 className="card-title">Members Directory ({filteredMembers.length})</h3>
                  <p className="text-muted" style={{ fontSize: '0.82rem' }}>Athlete profiles, memberships, RFID passes, and check-ins</p>
                </div>
                <button className="btn-red" onClick={() => handleOpenMemberModal()}>
                  <UserPlus size={16} />
                  <span>Register Member</span>
                </button>
              </div>

              {/* Filter controls */}
              <div className="row g-3 mb-4">
                <div className="col-12 col-md-6 col-lg-4">
                  <div className="search-box w-100">
                    <Search size={16} className="search-icon" />
                    <input
                      type="text"
                      className="search-input w-100"
                      placeholder="Search by name, phone, RFID..."
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                    />
                  </div>
                </div>
                <div className="col-12 col-md-6 col-lg-4">
                  <select
                    className="input-athletic"
                    style={{ paddingLeft: '14px' }}
                    value={memberBranchFilter}
                    onChange={(e) => setMemberBranchFilter(e.target.value)}
                  >
                    <option value="">All Branches</option>
                    {branches.map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.name} ({b.city})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {filteredMembers.length > 0 ? (
                <div className="table-responsive">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Member</th>
                        <th>Phone</th>
                        <th>Branch</th>
                        <th>Plan Type</th>
                        <th>RFID Pass</th>
                        <th>Status</th>
                        <th className="text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredMembers.map((m) => (
                        <tr key={m._id}>
                          <td>
                            <div className="d-flex align-items-center gap-2">
                              <div className="avatar-circle">
                                {m.name ? m.name.slice(0, 2).toUpperCase() : 'ME'}
                              </div>
                              <div>
                                <strong className="text-white d-block">{m.name}</strong>
                                <span className="text-muted" style={{ fontSize: '0.75rem' }}>{m.email || m.gender}</span>
                              </div>
                            </div>
                          </td>
                          <td className="text-silver">{m.phone}</td>
                          <td>
                            <span className="badge badge-secondary">{m.branchName}</span>
                          </td>
                          <td>
                            <span className="badge badge-owner">₹{m.amountPaid} • {m.planType}</span>
                          </td>
                          <td>
                            <span className="info-code">{m.rfidTag}</span>
                          </td>
                          <td>
                            <span className={`badge ${m.status === 'ACTIVE' ? 'badge-success' : 'badge-danger'}`}>
                              {m.status}
                            </span>
                          </td>
                          <td className="text-end">
                            <button
                              className="btn btn-outline-success btn-sm p-1 px-2 border-0 text-success me-1"
                              onClick={() => handleMemberCheckIn(m._id, m.name)}
                              title="Instant Gate RFID Check-In"
                            >
                              <Check size={14} /> Check-In
                            </button>
                            <button
                              className="btn btn-outline-secondary btn-sm p-1 px-2 border-dark text-white me-1"
                              onClick={() => handleOpenMemberModal(m)}
                              title="Edit Member"
                            >
                              <Edit2 size={13} />
                            </button>
                            <button
                              className="btn btn-outline-danger btn-sm p-1 px-2 border-0 text-red"
                              onClick={() => handleDeleteMember(m._id)}
                              title="Delete Member"
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-5 text-muted">
                  <Users size={48} className="mb-3 text-red" />
                  <h4>No Members Found</h4>
                  <p>Register members to assign memberships and issue RFID turnstile keys.</p>
                  <button className="btn-red mt-2" onClick={() => handleOpenMemberModal()}>
                    <UserPlus size={16} /> Register Member
                  </button>
                </div>
              )}
            </div>
          )}

          {/* =================== TAB 5: LIVE RFID ATTENDANCE =================== */}
          {activeTab === 'Attendance' && (
            <div className="content-card">
              <div className="card-header-clean">
                <div>
                  <h3 className="card-title">Live RFID & Biometric Gate Telemetry</h3>
                  <p className="text-muted" style={{ fontSize: '0.82rem' }}>
                    Sub-second turnstile gate access events and headcount telemetry
                  </p>
                </div>

                <div className="d-flex align-items-center gap-2">
                  <select
                    className="input-athletic"
                    style={{ width: '200px', paddingLeft: '14px' }}
                    value={attendanceBranchFilter}
                    onChange={(e) => setAttendanceBranchFilter(e.target.value)}
                  >
                    <option value="">All Branches</option>
                    {branches.map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {filteredAttendance.length > 0 ? (
                <div className="table-responsive">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Timestamp</th>
                        <th>Member Name</th>
                        <th>Branch Location</th>
                        <th>Gate Method</th>
                        <th>Access Result</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredAttendance.map((log) => (
                        <tr key={log._id}>
                          <td className="text-muted">
                            <Clock size={13} className="text-red me-1 inline" />
                            {new Date(log.timestamp).toLocaleString()}
                          </td>
                          <td>
                            <strong className="text-white">{log.memberName}</strong>
                          </td>
                          <td>
                            <span className="badge badge-owner">{log.branchName}</span>
                          </td>
                          <td>
                            <span className="info-code">{log.type}</span>
                          </td>
                          <td>
                            <span className={`badge ${log.status === 'GRANTED' ? 'badge-success' : 'badge-danger'}`}>
                              {log.status === 'GRANTED' ? 'ACCESS GRANTED' : 'ACCESS DENIED'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-5 text-muted">
                  <CalendarCheck2 size={48} className="mb-3 text-red" />
                  <h4>No Attendance Logs Recorded</h4>
                  <p>Turnstile events will automatically stream here in real-time.</p>
                </div>
              )}
            </div>
          )}



          {/* =================== TAB 6: SETTINGS =================== */}
          {activeTab === 'Settings' && (
            <div className="row g-4">
              <div className="col-12 col-lg-8">
                <div className="content-card">
                  <div className="card-header-clean">
                    <div>
                      <h3 className="card-title">Gym Profile & Franchise Settings</h3>
                      <p className="text-muted" style={{ fontSize: '0.82rem' }}>Configure primary gym brand, contacts, and headquarters</p>
                    </div>
                  </div>

                  <form onSubmit={handleSaveGymProfile}>
                    <div className="row g-3">
                      <div className="col-12 col-md-6">
                        <label className="label-athletic">Gym / Franchise Name *</label>
                        <input
                          type="text"
                          className="input-athletic"
                          style={{ paddingLeft: '14px' }}
                          value={gymForm.name}
                          onChange={(e) => setGymForm({ ...gymForm, name: e.target.value })}
                          required
                        />
                      </div>
                      <div className="col-12 col-md-6">
                        <label className="label-athletic">Official Email *</label>
                        <input
                          type="email"
                          className="input-athletic"
                          style={{ paddingLeft: '14px' }}
                          value={gymForm.email}
                          onChange={(e) => setGymForm({ ...gymForm, email: e.target.value })}
                          required
                        />
                      </div>
                      <div className="col-12 col-md-6">
                        <label className="label-athletic">Official Gym Phone</label>
                        <input
                          type="text"
                          className="input-athletic"
                          style={{ paddingLeft: '14px' }}
                          value={gymForm.phone}
                          onChange={(e) => setGymForm({ ...gymForm, phone: e.target.value })}
                        />
                      </div>
                      <div className="col-12 col-md-6">
                        <label className="label-athletic">Gym Logo URL / Path</label>
                        <input
                          type="text"
                          className="input-athletic"
                          style={{ paddingLeft: '14px' }}
                          placeholder="e.g. /ro-logo.svg"
                          value={gymForm.logo || ''}
                          onChange={(e) => setGymForm({ ...gymForm, logo: e.target.value })}
                        />
                      </div>
                      <div className="col-12 col-md-4">
                        <label className="label-athletic">City</label>
                        <input
                          type="text"
                          className="input-athletic"
                          style={{ paddingLeft: '14px' }}
                          value={gymForm.city}
                          onChange={(e) => setGymForm({ ...gymForm, city: e.target.value })}
                        />
                      </div>
                      <div className="col-12 col-md-4">
                        <label className="label-athletic">State</label>
                        <input
                          type="text"
                          className="input-athletic"
                          style={{ paddingLeft: '14px' }}
                          value={gymForm.state || ''}
                          onChange={(e) => setGymForm({ ...gymForm, state: e.target.value })}
                        />
                      </div>
                      <div className="col-12 col-md-4">
                        <label className="label-athletic">Pincode</label>
                        <input
                          type="text"
                          className="input-athletic"
                          style={{ paddingLeft: '14px' }}
                          value={gymForm.pincode || ''}
                          onChange={(e) => setGymForm({ ...gymForm, pincode: e.target.value })}
                        />
                      </div>
                      <div className="col-12">
                        <label className="label-athletic">Headquarters Address</label>
                        <input
                          type="text"
                          className="input-athletic"
                          style={{ paddingLeft: '14px' }}
                          value={gymForm.address}
                          onChange={(e) => setGymForm({ ...gymForm, address: e.target.value })}
                        />
                      </div>
                      <div className="col-12 col-md-6">
                        <label className="label-athletic">Owner Full Name</label>
                        <input
                          type="text"
                          className="input-athletic"
                          style={{ paddingLeft: '14px' }}
                          value={gymForm.ownerName || ''}
                          onChange={(e) => setGymForm({ ...gymForm, ownerName: e.target.value })}
                        />
                      </div>
                      <div className="col-12 col-md-6">
                        <label className="label-athletic">Owner Mobile Contact</label>
                        <input
                          type="text"
                          className="input-athletic"
                          style={{ paddingLeft: '14px' }}
                          value={gymForm.ownerPhone || ''}
                          onChange={(e) => setGymForm({ ...gymForm, ownerPhone: e.target.value })}
                        />
                      </div>
                      <div className="col-12 mt-4">
                        <button type="submit" className="btn-red">
                          <span>Save Franchise Settings</span>
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              </div>

              <div className="col-12 col-lg-4">
                <div className="content-card">
                  <div className="card-header-clean">
                    <h3 className="card-title">SaaS Subscription</h3>
                  </div>
                  <div className="info-grid-list">
                    <div className="info-item">
                      <span className="info-label">Current Plan</span>
                      <span className="info-value text-red">{gymProfile?.planName || 'Franchise Growth Pro'}</span>
                    </div>
                    <div className="info-item">
                      <span className="info-label">Branches Allocated</span>
                      <span className="info-value">{branches.length} / {metrics.maxBranches}</span>
                    </div>
                    <div className="info-item">
                      <span className="info-label">Members Capacity</span>
                      <span className="info-value">{members.length} / {metrics.maxMembers}</span>
                    </div>
                    <div className="info-item">
                      <span className="info-label">RFID Telemetry</span>
                      <span className="badge badge-success">Enabled</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
            </>
          )}
        </div>
      </main>

      {/* =================== MODAL: ADD / EDIT BRANCH =================== */}
      {showBranchModal && (
        <div className="custom-modal-backdrop" onClick={() => setShowBranchModal(false)}>
          <div className="custom-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-center mb-4 pb-2 border-bottom border-dark">
              <h3 className="font-hero fs-4 text-white m-0">
                {editingBranch ? 'Edit Gym Branch' : 'Add New Gym Branch'}
              </h3>
              <button className="btn text-white p-1" onClick={() => setShowBranchModal(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveBranch}>
              <div className="row g-3">
                <div className="col-12">
                  <label className="label-athletic">Branch Name *</label>
                  <input
                    type="text"
                    className="input-athletic"
                    style={{ paddingLeft: '14px' }}
                    placeholder="e.g. RK Prajapati Downtown Arena"
                    value={branchForm.name}
                    onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })}
                    required
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="label-athletic">City *</label>
                  <input
                    type="text"
                    className="input-athletic"
                    style={{ paddingLeft: '14px' }}
                    value={branchForm.city}
                    onChange={(e) => setBranchForm({ ...branchForm, city: e.target.value })}
                    required
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="label-athletic">State</label>
                  <input
                    type="text"
                    className="input-athletic"
                    style={{ paddingLeft: '14px' }}
                    value={branchForm.state}
                    onChange={(e) => setBranchForm({ ...branchForm, state: e.target.value })}
                  />
                </div>
                <div className="col-12">
                  <label className="label-athletic">Address</label>
                  <input
                    type="text"
                    className="input-athletic"
                    style={{ paddingLeft: '14px' }}
                    placeholder="Street, Building, Floor"
                    value={branchForm.address}
                    onChange={(e) => setBranchForm({ ...branchForm, address: e.target.value })}
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="label-athletic">Contact Phone</label>
                  <input
                    type="text"
                    className="input-athletic"
                    style={{ paddingLeft: '14px' }}
                    placeholder="+91 98765 43210"
                    value={branchForm.phone}
                    onChange={(e) => setBranchForm({ ...branchForm, phone: e.target.value })}
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="label-athletic">Branch Manager</label>
                  <select
                    className="input-athletic"
                    style={{ paddingLeft: '14px' }}
                    value={branchForm.managerId}
                    onChange={(e) => setBranchForm({ ...branchForm, managerId: e.target.value })}
                  >
                    <option value="">Unassigned</option>
                    {managers.map((m) => (
                      <option key={m._id} value={m._id}>
                        {m.name} ({m.email})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-6 col-md-6">
                  <label className="label-athletic">Opening Hours</label>
                  <input
                    type="text"
                    className="input-athletic"
                    style={{ paddingLeft: '14px' }}
                    value={branchForm.openingTime}
                    onChange={(e) => setBranchForm({ ...branchForm, openingTime: e.target.value })}
                  />
                </div>
                <div className="col-6 col-md-6">
                  <label className="label-athletic">Closing Hours</label>
                  <input
                    type="text"
                    className="input-athletic"
                    style={{ paddingLeft: '14px' }}
                    value={branchForm.closingTime}
                    onChange={(e) => setBranchForm({ ...branchForm, closingTime: e.target.value })}
                  />
                </div>

                <div className="col-12 mt-4 d-flex justify-content-end gap-2">
                  <button type="button" className="btn btn-secondary-sm" onClick={() => setShowBranchModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn-red">
                    <span>{editingBranch ? 'Update Branch' : 'Create Branch'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================== MODAL: CREATE / EDIT BRANCH MANAGER =================== */}
      {showManagerModal && (
        <div className="custom-modal-backdrop" onClick={() => setShowManagerModal(false)}>
          <div className="custom-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-center mb-4 pb-2 border-bottom border-dark">
              <h3 className="font-hero fs-4 text-white m-0">
                {editingManager ? 'Edit Branch Manager' : 'Create Branch Manager'}
              </h3>
              <button className="btn text-white p-1" onClick={() => setShowManagerModal(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveManager}>
              <div className="row g-3">
                <div className="col-12">
                  <label className="label-athletic">Full Name *</label>
                  <input
                    type="text"
                    className="input-athletic"
                    style={{ paddingLeft: '14px' }}
                    placeholder="e.g. Ramesh Prajapati"
                    value={managerForm.name}
                    onChange={(e) => setManagerForm({ ...managerForm, name: e.target.value })}
                    required
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="label-athletic">Manager Email *</label>
                  <input
                    type="email"
                    className="input-athletic"
                    style={{ paddingLeft: '14px' }}
                    placeholder="manager@gym.com"
                    value={managerForm.email}
                    onChange={(e) => setManagerForm({ ...managerForm, email: e.target.value })}
                    required
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="label-athletic">Phone Number</label>
                  <input
                    type="text"
                    className="input-athletic"
                    style={{ paddingLeft: '14px' }}
                    placeholder="+91 98765 00000"
                    value={managerForm.phone}
                    onChange={(e) => setManagerForm({ ...managerForm, phone: e.target.value })}
                  />
                </div>
                <div className="col-12">
                  <label className="label-athletic">
                    {editingManager ? 'New Password (leave blank to keep current)' : 'Login Password *'}
                  </label>
                  <input
                    type="password"
                    className="input-athletic"
                    style={{ paddingLeft: '14px' }}
                    placeholder="Minimum 6 characters"
                    value={managerForm.password}
                    onChange={(e) => setManagerForm({ ...managerForm, password: e.target.value })}
                    required={!editingManager}
                  />
                </div>
                <div className="col-12">
                  <label className="label-athletic">Assign Gym Branch</label>
                  {(() => {
                    const availableBranches = branches.filter((b) => {
                      const isCurrentManagersBranch =
                        editingManager?.branchId && String(editingManager.branchId) === String(b._id);
                      if (isCurrentManagersBranch) return true;
                      const hasManagerOnBranch =
                        Boolean(b.managerId) ||
                        managers.some((m) => m.branchId && String(m.branchId) === String(b._id));
                      return !hasManagerOnBranch;
                    });

                    return (
                      <>
                        <select
                          className="input-athletic"
                          style={{ paddingLeft: '14px' }}
                          value={managerForm.branchId}
                          onChange={(e) => setManagerForm({ ...managerForm, branchId: e.target.value })}
                        >
                          <option value="">Unassigned (No Branch)</option>
                          {availableBranches.map((b) => (
                            <option key={b._id} value={b._id}>
                              {b.name} ({b.city})
                            </option>
                          ))}
                        </select>
                        {branches.length > 0 && availableBranches.length === 0 && (
                          <small className="text-warning d-block mt-1" style={{ fontSize: '0.75rem' }}>
                            All existing branches already have a manager assigned. You can still create this manager as Unassigned.
                          </small>
                        )}
                      </>
                    );
                  })()}
                </div>

                <div className="col-12 mt-4 d-flex justify-content-end gap-2">
                  <button type="button" className="btn btn-secondary-sm" onClick={() => setShowManagerModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn-red">
                    <span>{editingManager ? 'Update Manager' : 'Create Manager Account'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================== MODAL: REGISTER / EDIT MEMBER =================== */}
      {showMemberModal && (
        <div className="custom-modal-backdrop" onClick={() => setShowMemberModal(false)}>
          <div className="custom-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-center mb-4 pb-2 border-bottom border-dark">
              <h3 className="font-hero fs-4 text-white m-0">
                {editingMember ? 'Edit Member Details' : 'Register New Gym Member'}
              </h3>
              <button className="btn text-white p-1" onClick={() => setShowMemberModal(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveMember}>
              <div className="row g-3">
                <div className="col-12 col-md-6">
                  <label className="label-athletic">Member Full Name *</label>
                  <input
                    type="text"
                    className="input-athletic"
                    style={{ paddingLeft: '14px' }}
                    placeholder="e.g. Rahul Sharma"
                    value={memberForm.name}
                    onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })}
                    required
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="label-athletic">Phone Number *</label>
                  <input
                    type="text"
                    className="input-athletic"
                    style={{ paddingLeft: '14px' }}
                    placeholder="+91 99887 76655"
                    value={memberForm.phone}
                    onChange={(e) => setMemberForm({ ...memberForm, phone: e.target.value })}
                    required
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="label-athletic">Email Address</label>
                  <input
                    type="email"
                    className="input-athletic"
                    style={{ paddingLeft: '14px' }}
                    placeholder="athlete@gym.com"
                    value={memberForm.email}
                    onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })}
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="label-athletic">Gender</label>
                  <select
                    className="input-athletic"
                    style={{ paddingLeft: '14px' }}
                    value={memberForm.gender}
                    onChange={(e) => setMemberForm({ ...memberForm, gender: e.target.value })}
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div className="col-12 col-md-6">
                  <label className="label-athletic">Select Branch *</label>
                  <select
                    className="input-athletic"
                    style={{ paddingLeft: '14px' }}
                    value={memberForm.branchId}
                    onChange={(e) => setMemberForm({ ...memberForm, branchId: e.target.value })}
                    required
                  >
                    <option value="">Choose Branch</option>
                    {branches.map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.name} ({b.city})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-12 col-md-6">
                  <label className="label-athletic">Membership Package</label>
                  <select
                    className="input-athletic"
                    style={{ paddingLeft: '14px' }}
                    value={memberForm.planType}
                    onChange={(e) => {
                      const selectedType = e.target.value;
                      let defaultAmount = 49;
                      let defaultDays = 30;
                      if (selectedType === 'QUARTERLY') {
                        defaultAmount = 129;
                        defaultDays = 90;
                      } else if (selectedType === 'ANNUAL') {
                        defaultAmount = 399;
                        defaultDays = 365;
                      } else if (selectedType === 'VIP_PASS') {
                        defaultAmount = 249;
                        defaultDays = 30;
                      } else if (selectedType === 'TRIAL') {
                        defaultAmount = 10;
                        defaultDays = 1;
                      }
                      setMemberForm({
                        ...memberForm,
                        planType: selectedType,
                        amountPaid: defaultAmount,
                        durationDays: defaultDays,
                      });
                    }}
                  >
                    <option value="MONTHLY">Monthly Standard (₹49 / 30 Days)</option>
                    <option value="QUARTERLY">Quarterly HIIT (₹129 / 90 Days)</option>
                    <option value="ANNUAL">Annual VIP All-Access (₹399 / 365 Days)</option>
                    <option value="VIP_PASS">Personal Training Pass (₹249 / 30 Days)</option>
                    <option value="TRIAL">Single Day Pass (₹10 / 1 Day)</option>
                  </select>
                </div>
                <div className="col-12 col-md-6">
                  <label className="label-athletic">Amount Paid (₹)</label>
                  <input
                    type="number"
                    className="input-athletic"
                    style={{ paddingLeft: '14px' }}
                    value={memberForm.amountPaid}
                    onChange={(e) => setMemberForm({ ...memberForm, amountPaid: e.target.value })}
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="label-athletic">RFID Turnstile Tag Key</label>
                  <input
                    type="text"
                    className="input-athletic"
                    style={{ paddingLeft: '14px' }}
                    value={memberForm.rfidTag}
                    onChange={(e) => setMemberForm({ ...memberForm, rfidTag: e.target.value })}
                  />
                </div>

                <div className="col-12 mt-4 d-flex justify-content-end gap-2">
                  <button type="button" className="btn btn-secondary-sm" onClick={() => setShowMemberModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn-red">
                    <span>{editingMember ? 'Update Member' : 'Register Member'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}



      {/* =================== ONBOARDING MODAL: GYM BRAND & FACILITY PROFILE =================== */}
      {/* =================== OPTIONAL QUICK SPECS MODAL (2-3 FIELDS ONLY) =================== */}
      {showQuickSpecsModal && (
        <div className="custom-modal-backdrop" onClick={() => setShowQuickSpecsModal(false)} style={{ zIndex: 1100 }}>
          <div
            className="custom-modal-card"
            style={{
              maxWidth: '480px',
              border: '1px solid rgba(255, 42, 42, 0.4)',
              boxShadow: '0 0 30px rgba(0,0,0,0.8), 0 0 20px rgba(255,42,42,0.15)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom border-dark">
              <div className="d-flex align-items-center gap-2">
                <div
                  className="rounded-circle p-2 d-flex align-items-center justify-content-center"
                  style={{ background: 'rgba(255, 42, 42, 0.15)', border: '1px solid #ff2a2a' }}
                >
                  <Building2 size={20} className="text-red" />
                </div>
                <div>
                  <h3 className="font-hero fs-5 text-white m-0">Facility Specifications</h3>
                  <p className="text-muted m-0" style={{ fontSize: '0.78rem' }}>
                    2-3 operational details for passes & invoices
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="btn text-secondary p-1"
                onClick={() => setShowQuickSpecsModal(false)}
                title="Close"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveQuickSpecs}>
              <div className="row g-3">
                {/* 1. Facility Type */}
                <div className="col-12">
                  <label className="label-athletic">1. Facility / Gym Type</label>
                  <select
                    className="input-athletic"
                    style={{ paddingLeft: '14px' }}
                    value={quickSpecsForm.facilityType}
                    onChange={(e) => setQuickSpecsForm({ ...quickSpecsForm, facilityType: e.target.value })}
                  >
                    <option value="Commercial Gym & Fitness Club">Commercial Gym & Fitness Club</option>
                    <option value="CrossFit / Functional Box">CrossFit / Functional Box</option>
                    <option value="Strength & Powerlifting Gym">Strength & Powerlifting Gym</option>
                    <option value="Boutique Fitness Studio">Boutique Fitness Studio</option>
                    <option value="Personal Training Studio">Personal Training Studio</option>
                  </select>
                </div>

                {/* 2. Operating Hours */}
                <div className="col-12">
                  <label className="label-athletic">2. Facility Operating Hours</label>
                  <input
                    type="text"
                    className="input-athletic"
                    style={{ paddingLeft: '14px' }}
                    placeholder="e.g. 06:00 AM - 10:00 PM"
                    value={quickSpecsForm.operatingHours}
                    onChange={(e) => setQuickSpecsForm({ ...quickSpecsForm, operatingHours: e.target.value })}
                  />
                </div>

                {/* 3. Member Support WhatsApp / Contact */}
                <div className="col-12">
                  <label className="label-athletic">3. Member Helpdesk / Support WhatsApp</label>
                  <input
                    type="text"
                    className="input-athletic"
                    style={{ paddingLeft: '14px' }}
                    placeholder="e.g. +91 98765 43210"
                    value={quickSpecsForm.supportContact}
                    onChange={(e) => setQuickSpecsForm({ ...quickSpecsForm, supportContact: e.target.value })}
                  />
                </div>

                <div className="col-12 mt-4 d-flex justify-content-end gap-2">
                  <button
                    type="button"
                    className="btn btn-secondary-sm"
                    onClick={() => setShowQuickSpecsModal(false)}
                  >
                    Skip for Now
                  </button>
                  <button
                    type="submit"
                    className="btn-red px-3"
                    disabled={savingSpecs}
                  >
                    {savingSpecs ? (
                      <>
                        <Loader2 className="animate-spin" size={16} />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <span>Save Specs</span>
                        <ArrowRight size={16} />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================== MODAL: SUBSCRIPTION PLAN RENEWAL & UPGRADE =================== */}
      {showRenewModal && (
        <div className="custom-modal-backdrop" onClick={() => setShowRenewModal(false)} style={{ zIndex: 1100 }}>
          <div
            className="custom-modal-card"
            style={{
              maxWidth: '960px',
              border: '1px solid rgba(255, 42, 42, 0.4)',
              boxShadow: '0 0 30px rgba(0,0,0,0.85), 0 0 20px rgba(255,42,42,0.2)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="d-flex align-items-center justify-content-between mb-4 pb-3 border-bottom border-dark">
              <div className="d-flex align-items-center gap-3">
                <div
                  className="rounded-circle p-2 d-flex align-items-center justify-content-center"
                  style={{ background: 'rgba(255, 42, 42, 0.15)', border: '1px solid #ff2a2a' }}
                >
                  <CreditCard size={22} className="text-red" />
                </div>
                <div>
                  <h3 className="font-hero fs-4 text-white m-0">Subscription Plans & Renewal</h3>
                  <p className="text-muted m-0" style={{ fontSize: '0.82rem' }}>
                    Select an official plan tier to activate or extend modules for <strong>{gymProfile?.name || 'Your Gym'}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="btn text-secondary p-1"
                onClick={() => setShowRenewModal(false)}
                title="Close"
              >
                <X size={20} />
              </button>
            </div>

            {/* Billing Cycle Switch */}
            <div className="d-flex justify-content-center align-items-center gap-3 mb-4">
              <span className={renewCycle === 'monthly' ? 'text-white fw-bold' : 'text-muted'}>Monthly Billing</span>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary px-3 py-1 text-white border-dark"
                onClick={() => setRenewCycle((prev) => (prev === 'monthly' ? 'yearly' : 'monthly'))}
              >
                Switch to {renewCycle === 'monthly' ? 'Annual (20% OFF)' : 'Monthly'}
              </button>
              <span className={renewCycle === 'yearly' ? 'text-warning fw-bold' : 'text-muted'}>
                Annual (Save 20%)
              </span>
            </div>

            {/* Plans Grid */}
            <div className="row g-4 text-start">
              {displayRenewalPlans.map((plan) => {
                const isYearly = renewCycle === 'yearly';
                const monthlyRate = Number(plan.price || plan.monthlyPrice) || 1999;
                const yearlyRate = Number(plan.yearlyPrice) || Math.round(monthlyRate * 0.8);
                const price = isYearly ? yearlyRate : monthlyRate;
                const isPopular =
                  plan.isPopular ||
                  plan.name?.toLowerCase().includes('growth') ||
                  plan.name?.toLowerCase().includes('pro');

                return (
                  <div key={plan._id || plan.id} className="col-12 col-md-6 col-lg-4">
                    <div
                      className="p-4 rounded-3 h-100 d-flex flex-column"
                      style={{
                        backgroundColor: '#0a0d14',
                        border: isPopular ? '2px solid #ff2a2a' : '1px solid rgba(255, 255, 255, 0.1)',
                        boxShadow: isPopular ? '0 0 20px rgba(255,42,42,0.2)' : 'none',
                        position: 'relative',
                      }}
                    >
                      {isPopular && (
                        <div
                          className="position-absolute top-0 start-50 translate-middle badge bg-danger text-white px-3 py-1"
                          style={{ fontSize: '0.7rem', letterSpacing: '0.06em' }}
                        >
                          RECOMMENDED
                        </div>
                      )}

                      <h4 className="font-hero text-white mb-1">{plan.name}</h4>
                      <p className="text-muted small mb-3">
                        {plan.description || plan.tagline || 'Gym operations & biometric IoT sync'}
                      </p>

                      <div className="mb-3">
                        <span className="font-hero text-white fw-bold" style={{ fontSize: '2rem' }}>
                          ₹{price}
                        </span>
                        <span className="text-muted small"> / month</span>
                      </div>

                      <div className="py-2 border-top border-bottom border-dark mb-3">
                        <div className="d-flex justify-content-between text-silver small mb-1">
                          <span>Branch Locations:</span>
                          <strong className="text-white">
                            {plan.maxBranches >= 999 ? 'Unlimited' : plan.maxBranches}
                          </strong>
                        </div>
                        <div className="d-flex justify-content-between text-silver small">
                          <span>Member Capacity:</span>
                          <strong className="text-white">
                            {plan.maxMembers >= 99999 ? 'Unlimited' : plan.maxMembers}
                          </strong>
                        </div>
                      </div>

                      <ul className="list-unstyled d-flex flex-column gap-2 mb-4 flex-grow-1">
                        {(plan.features || [
                          'Full Module Access',
                          'Turnstile Gate RFID Cloud Sync',
                          'WhatsApp Automated Invoicing',
                          'Staff & Trainer Logs',
                        ])
                          .slice(0, 5)
                          .map((f, i) => (
                            <li key={i} className="d-flex align-items-center gap-2 text-silver small">
                              <CheckCircle2 size={15} className="text-success flex-shrink-0" />
                              <span>{f}</span>
                            </li>
                          ))}
                      </ul>

                      <button
                        type="button"
                        className={isPopular ? 'btn-red w-100 py-2' : 'btn btn-outline-light w-100 py-2 fw-semibold'}
                        disabled={renewingPlanId === (plan._id || plan.id)}
                        onClick={() => handleRenewPlan(plan)}
                      >
                        {renewingPlanId === (plan._id || plan.id) ? (
                          <span className="d-flex align-items-center justify-content-center gap-2">
                            <Loader2 className="animate-spin" size={16} /> Processing...
                          </span>
                        ) : (
                          <span>⚡ Activate / Renew Plan</span>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
      {/* Post-OAuth Onboarding Popup for New Google / GitHub Sign-ups */}
      <OAuthOnboardingModal
        isOpen={showOAuthOnboarding}
        onComplete={() => {
          setShowOAuthOnboarding(false);
          loadData();
        }}
      />
    </div>
  );
};

export default Dashboard;
