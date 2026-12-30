import React, { useState, useEffect, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { clearAuth } from '../../store/slices/authSlice';
import DynamicLogo from '../../components/DynamicLogo';
import gymOwnerApi from '../../services/gymOwnerApi';
import { BranchManagerOperationsTabs } from './BranchManagerOperationsTabs';
import Swal from 'sweetalert2';
import {
  LayoutDashboard,
  Users,
  CreditCard,
  CalendarCheck2,
  Award,
  UserCheck,
  PhoneCall,
  Wallet,
  Receipt,
  Package,
  Dumbbell,
  BarChart3,
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronRight,
  RefreshCw,
  Plus,
  Search,
  Edit2,
  Trash2,
  Eye,
  ShieldAlert,
  CheckCircle2,
  Clock,
  TrendingUp,
  UserPlus,
  QrCode,
  Ban,
} from 'lucide-react';

const SIDEBAR_ITEMS = [
  { id: 'Dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'Members', label: 'Members', icon: Users },
  { id: 'Memberships', label: 'Memberships', icon: CreditCard },
  { id: 'Attendance', label: 'Attendance', icon: CalendarCheck2 },
  { id: 'Trainers', label: 'Trainers', icon: Award },
  { id: 'Staff', label: 'Staff', icon: UserCheck },
  { id: 'Leads', label: 'Leads / CRM', icon: PhoneCall },
  { id: 'Payments', label: 'Payments', icon: Wallet },
  { id: 'Expenses', label: 'Expenses', icon: Receipt },
  { id: 'Products', label: 'Products & Inventory', icon: Package },
  { id: 'Equipment', label: 'Equipment', icon: Dumbbell },
  { id: 'Reports', label: 'Reports & Analytics', icon: BarChart3 },
  { id: 'Notifications', label: 'Notifications', icon: Bell },
  { id: 'Settings', label: 'Branch Settings', icon: Settings },
];

const BranchManagerDashboard = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);

  const [activeTab, setActiveTab] = useState('Dashboard');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const [dashboardData, setDashboardData] = useState(null);
  const [members, setMembers] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [staff, setStaff] = useState([]);
  const [leads, setLeads] = useState([]);
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [products, setProducts] = useState([]);
  const [equipment, setEquipment] = useState([]);

  // Filters
  const [memberFilter, setMemberFilter] = useState('ALL');
  const [memberSearch, setMemberSearch] = useState('');
  const [membershipFilter, setMembershipFilter] = useState('ALL');
  const [attendanceFilter, setAttendanceFilter] = useState('TODAY');
  const [staffRoleFilter, setStaffRoleFilter] = useState('ALL');

  // Modals
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [viewMemberProfile, setViewMemberProfile] = useState(null);
  const [memberForm, setMemberForm] = useState({
    name: '',
    email: '',
    phone: '',
    gender: 'MALE',
    age: '',
    address: '',
    emergencyContact: '',
    planType: 'MONTHLY',
    amountPaid: 1500,
    paymentMethod: 'UPI',
    assignedTrainerId: '',
    assignedTrainerName: '',
  });

  const [showTrainerModal, setShowTrainerModal] = useState(false);
  const [editingTrainer, setEditingTrainer] = useState(null);
  const [trainerForm, setTrainerForm] = useState({
    name: '',
    email: '',
    phone: '',
    specialization: 'Strength & Conditioning',
    experience: '3 Years',
    salary: 25000,
    availability: '06:00 AM - 02:00 PM',
    schedule: 'Mon - Sat',
  });

  const [showStaffModal, setShowStaffModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [staffForm, setStaffForm] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'RECEPTIONIST',
    salary: 15000,
    shift: '08:00 AM - 05:00 PM',
  });

  const loadAllData = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, memRes, attRes, trRes, stRes, leadRes, payRes, expRes, prodRes, eqRes] =
        await Promise.allSettled([
          gymOwnerApi.get('/api/owner/branch-ops/dashboard'),
          gymOwnerApi.get('/api/owner/members'),
          gymOwnerApi.get('/api/owner/attendance'),
          gymOwnerApi.get('/api/owner/branch-ops/trainers'),
          gymOwnerApi.get('/api/owner/branch-ops/staff'),
          gymOwnerApi.get('/api/owner/branch-ops/leads'),
          gymOwnerApi.get('/api/owner/branch-ops/payments'),
          gymOwnerApi.get('/api/owner/branch-ops/expenses'),
          gymOwnerApi.get('/api/owner/branch-ops/products'),
          gymOwnerApi.get('/api/owner/branch-ops/equipment'),
        ]);

      if (dashRes.status === 'fulfilled' && dashRes.value.data?.success) setDashboardData(dashRes.value.data.data);
      if (memRes.status === 'fulfilled' && memRes.value.data?.success) setMembers(memRes.value.data.data);
      if (attRes.status === 'fulfilled' && attRes.value.data?.success) setAttendance(attRes.value.data.data);
      if (trRes.status === 'fulfilled' && trRes.value.data?.success) setTrainers(trRes.value.data.data);
      if (stRes.status === 'fulfilled' && stRes.value.data?.success) setStaff(stRes.value.data.data);
      if (leadRes.status === 'fulfilled' && leadRes.value.data?.success) setLeads(leadRes.value.data.data);
      if (payRes.status === 'fulfilled' && payRes.value.data?.success) setPayments(payRes.value.data.data);
      if (expRes.status === 'fulfilled' && expRes.value.data?.success) setExpenses(expRes.value.data.data);
      if (prodRes.status === 'fulfilled' && prodRes.value.data?.success) setProducts(prodRes.value.data.data);
      if (eqRes.status === 'fulfilled' && eqRes.value.data?.success) setEquipment(eqRes.value.data.data);
    } catch (err) {
      console.error('Failed to load branch manager workspace:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  const handleLogout = () => {
    Swal.fire({
      title: 'Logout?',
      text: 'Are you sure you want to end your Branch Manager session?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#ff2a2a',
      cancelButtonColor: '#1e2433',
      confirmButtonText: 'Yes, Logout',
      background: '#10141d',
      color: '#ffffff',
    }).then((result) => {
      if (result.isConfirmed) {
        localStorage.removeItem('token');
        dispatch(clearAuth());
        navigate('/', { replace: true });
      }
    });
  };

  // =====================================
  // MEMBER HANDLERS
  // =====================================
  const handleSaveMember = async (e) => {
    e.preventDefault();
    try {
      const selectedTrainer = trainers.find((t) => t._id === memberForm.assignedTrainerId);
      const payload = {
        ...memberForm,
        branchId: user?.branchId,
        assignedTrainerName: selectedTrainer ? selectedTrainer.name : memberForm.assignedTrainerName,
      };
      if (editingMember) {
        await gymOwnerApi.put(`/api/owner/members/${editingMember._id}`, payload);
        Swal.fire({ title: 'Updated', text: 'Member profile updated', icon: 'success', timer: 1300, showConfirmButton: false, background: '#10141d', color: '#fff' });
      } else {
        await gymOwnerApi.post('/api/owner/members', payload);
        Swal.fire({ title: 'Registered', text: 'New member registered to branch', icon: 'success', timer: 1300, showConfirmButton: false, background: '#10141d', color: '#fff' });
      }
      setShowMemberModal(false);
      loadAllData();
    } catch (err) {
      Swal.fire({ title: 'Error', text: err.response?.data?.message || 'Failed to save member', icon: 'error', background: '#10141d', color: '#fff' });
    }
  };

  const handleRenewMembership = async (member) => {
    const { value: formValues } = await Swal.fire({
      title: `Renew Membership: ${member.name}`,
      html: `
        <select id="renew-plan" class="swal2-input" style="background:#151a26;color:#fff;">
          <option value="MONTHLY">Monthly (30 Days)</option>
          <option value="QUARTERLY">Quarterly (90 Days)</option>
          <option value="HALF_YEARLY">Half Yearly (180 Days)</option>
          <option value="ANNUAL">Annual (365 Days)</option>
        </select>
        <input id="renew-amount" type="number" class="swal2-input" value="1500" placeholder="Amount (₹)">
        <select id="renew-method" class="swal2-input" style="background:#151a26;color:#fff;">
          <option value="UPI">UPI</option>
          <option value="CASH">Cash</option>
          <option value="CARD">Card</option>
          <option value="ONLINE">Online</option>
        </select>
      `,
      showCancelButton: true,
      confirmButtonColor: '#ff2a2a',
      confirmButtonText: 'Renew Now',
      background: '#10141d',
      color: '#fff',
      preConfirm: () => ({
        planType: document.getElementById('renew-plan').value,
        amountPaid: Number(document.getElementById('renew-amount').value) || 1500,
        paymentMethod: document.getElementById('renew-method').value,
      }),
    });

    if (formValues) {
      await gymOwnerApi.patch(`/api/owner/members/${member._id}/renew`, formValues);
      Swal.fire({ title: 'Renewed!', text: 'Membership extended and payment logged', icon: 'success', timer: 1400, showConfirmButton: false, background: '#10141d', color: '#fff' });
      loadAllData();
    }
  };

  const handleBlockMember = async (member) => {
    await gymOwnerApi.patch(`/api/owner/members/${member._id}/block`);
    loadAllData();
  };

  const handleDeleteMember = async (member) => {
    const res = await Swal.fire({
      title: `Remove ${member.name}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ff2a2a',
      background: '#10141d',
      color: '#fff',
    });
    if (res.isConfirmed) {
      await gymOwnerApi.delete(`/api/owner/members/${member._id}`);
      loadAllData();
    }
  };

  // =====================================
  // ATTENDANCE HANDLERS
  // =====================================
  const handleManualCheckIn = async (memberId) => {
    try {
      const res = await gymOwnerApi.post('/api/owner/attendance/checkin', { memberId, type: 'MANUAL' });
      Swal.fire({ title: 'Checked In', text: res.data?.message, icon: 'success', timer: 1200, showConfirmButton: false, background: '#10141d', color: '#fff' });
      loadAllData();
    } catch (err) {
      Swal.fire({ title: 'Error', text: err.response?.data?.message || 'Check-in failed', icon: 'error', background: '#10141d', color: '#fff' });
    }
  };

  const handleCheckOut = async (attId) => {
    await gymOwnerApi.patch(`/api/owner/attendance/${attId}/checkout`);
    loadAllData();
  };

  // =====================================
  // TRAINER & STAFF HANDLERS
  // =====================================
  const handleSaveTrainer = async (e) => {
    e.preventDefault();
    try {
      if (editingTrainer) {
        await gymOwnerApi.put(`/api/owner/branch-ops/trainers/${editingTrainer._id}`, trainerForm);
      } else {
        await gymOwnerApi.post('/api/owner/branch-ops/trainers', trainerForm);
      }
      Swal.fire({ title: 'Saved', text: 'Trainer saved successfully', icon: 'success', timer: 1200, showConfirmButton: false, background: '#10141d', color: '#fff' });
      setShowTrainerModal(false);
      loadAllData();
    } catch (err) {
      Swal.fire({ title: 'Error', text: err.response?.data?.message || 'Failed to save trainer', icon: 'error', background: '#000', color: '#fff' });
    }
  };

  const handleSaveStaff = async (e) => {
    e.preventDefault();
    try {
      if (editingStaff) {
        await gymOwnerApi.put(`/api/owner/branch-ops/staff/${editingStaff._id}`, staffForm);
      } else {
        await gymOwnerApi.post('/api/owner/branch-ops/staff', staffForm);
      }
      Swal.fire({ title: 'Saved', text: 'Staff member saved', icon: 'success', timer: 1200, showConfirmButton: false, background: '#10141d', color: '#fff' });
      setShowStaffModal(false);
      loadAllData();
    } catch (err) {
      Swal.fire({ title: 'Error', text: 'Failed to save staff', icon: 'error', background: '#10141d', color: '#fff' });
    }
  };

  const handleMarkStaffAttendance = async (staffId, status) => {
    await gymOwnerApi.post(`/api/owner/branch-ops/staff/${staffId}/attendance`, { status });
    Swal.fire({ title: 'Marked', text: `Staff marked ${status} for today`, icon: 'success', timer: 1000, showConfirmButton: false, background: '#10141d', color: '#fff' });
    loadAllData();
  };

  const cards = dashboardData?.cards || {};
  const charts = dashboardData?.charts || {};
  const branch = dashboardData?.branch || { name: user?.branchName || 'Assigned Branch' };
  const notifications = dashboardData?.notifications || [];
  const isSubscriptionExpired = Boolean(dashboardData?.isSubscriptionExpired);

  if (!loading && isSubscriptionExpired) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center p-4" style={{ backgroundColor: '#000000', color: '#ffffff' }}>
        <div className="content-card text-center p-4 p-md-5" style={{ maxWidth: '540px', borderColor: 'rgba(255, 42, 42, 0.5)' }}>
          <ShieldAlert size={56} className="text-red mb-3" />
          <h2 className="fw-bold text-white mb-2">Branch Dashboard Locked</h2>
          <p className="text-silver mb-4" style={{ fontSize: '0.95rem', lineHeight: 1.6 }}>
            Your Gym Owner&apos;s subscription or free trial has expired. All branch operations are temporarily locked until the Gym Owner renews their plan via Razorpay.
          </p>
          <div className="d-flex justify-content-center gap-2">
            <button onClick={loadAllData} className="btn btn-outline-light btn-sm px-3">
              <RefreshCw size={14} className="me-1" /> Check Status
            </button>
            <button onClick={handleLogout} className="btn-red">
              <LogOut size={16} /> Logout
            </button>
          </div>
        </div>
      </div>
    );
  }

  const now = new Date();
  const sevenDaysLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const filteredMembers = members.filter((m) => {
    const matchFilter =
      memberFilter === 'ALL' ||
      (memberFilter === 'ACTIVE' && m.status === 'ACTIVE' && !m.isBlocked) ||
      (memberFilter === 'INACTIVE' && (m.status !== 'ACTIVE' || m.isBlocked));
    const matchSearch =
      !memberSearch ||
      m.name?.toLowerCase().includes(memberSearch.toLowerCase()) ||
      m.phone?.includes(memberSearch) ||
      m.email?.toLowerCase().includes(memberSearch.toLowerCase());
    return matchFilter && matchSearch;
  });

  const filteredMemberships = members.filter((m) => {
    const end = m.endDate ? new Date(m.endDate) : null;
    if (membershipFilter === 'ACTIVE') return m.status === 'ACTIVE' && (!end || end > now);
    if (membershipFilter === 'EXPIRED') return m.status === 'EXPIRED' || (end && end <= now);
    if (membershipFilter === 'EXPIRING_SOON') return end && end > now && end <= sevenDaysLater;
    return true;
  });

  const filteredAttendance = attendance.filter((a) => {
    if (attendanceFilter === 'TODAY') return new Date(a.timestamp) >= startOfToday;
    return true;
  });

  return (
    <div className="dashboard-layout">
      {/* Desktop Sidebar */}
      <aside className="dashboard-sidebar d-none d-lg-flex">
        <div className="sidebar-brand">
          <DynamicLogo size="medium" subtitle="BRANCH MANAGER" />
        </div>

        <div className="sidebar-user-preview">
          <div className="user-avatar-small">
            {user?.name ? user.name.slice(0, 2).toUpperCase() : 'BM'}
          </div>
          <div className="user-meta-small">
            <p className="user-name-small">{user?.name || 'Branch Manager'}</p>
            <div className="d-flex align-items-center gap-1 mt-1 flex-wrap">
              <span className="user-role-badge">MANAGER</span>
              <span className="badge bg-danger text-white" style={{ fontSize: '0.62rem' }}>
                {branch?.name || 'Branch'}
              </span>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <p className="nav-group-title">BRANCH OPERATIONS</p>
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
                onClick={() => setActiveTab(item.id)}
              >
                <Icon size={17} className="nav-icon" />
                <span>{item.label}</span>
                {item.id === 'Notifications' && notifications.length > 0 && (
                  <span className="badge bg-danger ms-auto" style={{ fontSize: '0.65rem' }}>
                    {notifications.length}
                  </span>
                )}
                {isActive && <ChevronRight size={15} className="ms-auto" />}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <button onClick={handleLogout} className="sidebar-logout-btn">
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
            <div className="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom border-dark">
              <DynamicLogo size="small" subtitle="BRANCH MANAGER" />
              <button className="btn text-white p-1" onClick={() => setMobileDrawerOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <nav className="d-flex flex-column gap-1 flex-grow-1 overflow-auto">
              {SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    className={`sidebar-nav-item ${activeTab === item.id ? 'active' : ''}`}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileDrawerOpen(false);
                    }}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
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

      {/* Main Content */}
      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="d-flex align-items-center gap-3">
            <button className="btn text-white d-lg-none p-1" onClick={() => setMobileDrawerOpen(true)}>
              <Menu size={22} />
            </button>
            <div>
              <h2 className="page-heading">{SIDEBAR_ITEMS.find((i) => i.id === activeTab)?.label || activeTab}</h2>
              <p className="page-subheading">
                Branch: <strong className="text-white">{branch?.name || 'Assigned Branch'}</strong> ({branch?.city || 'Active Facility'})
              </p>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2">
            <button
              className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-2 text-white border-dark"
              onClick={loadAllData}
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              <span className="d-none d-sm-inline">Sync</span>
            </button>

            <div className="user-profile-pill">
              <div className="user-avatar-circle">{user?.name ? user.name[0].toUpperCase() : 'M'}</div>
              <div className="user-profile-details">
                <span className="user-profile-name">{user?.name || 'Manager'}</span>
                <span className="user-profile-email">{user?.email}</span>
              </div>
            </div>
          </div>
        </header>

        <div className="dashboard-content-wrapper">
          {/* =================== TAB 1: DASHBOARD =================== */}
          {activeTab === 'Dashboard' && (
            <>
              {/* 8 KPI Cards */}
              <div className="row g-3 mb-4">
                {[
                  { label: 'Total Members', value: cards.totalMembers ?? members.length, color: 'text-white' },
                  { label: 'Active Members', value: cards.activeMembers ?? 0, color: 'text-success' },
                  { label: 'Expired Memberships', value: cards.expiredMemberships ?? 0, color: 'text-danger' },
                  { label: "Today's Attendance", value: cards.todaysAttendance ?? 0, color: 'text-info' },
                  { label: 'Monthly Revenue', value: `₹${(cards.monthlyRevenue ?? 0).toLocaleString()}`, color: 'text-success' },
                  { label: 'Pending Payments', value: `₹${(cards.pendingPaymentsAmount ?? 0).toLocaleString()}`, color: 'text-warning' },
                  { label: 'Total Trainers', value: cards.totalTrainers ?? trainers.length, color: 'text-white' },
                  { label: 'New Enquiries', value: cards.newEnquiries ?? 0, color: 'text-info' },
                ].map((kpi) => (
                  <div key={kpi.label} className="col-6 col-md-3">
                    <div className="content-card p-3 h-100">
                      <p className="text-muted small text-uppercase fw-bold m-0" style={{ fontSize: '0.72rem' }}>{kpi.label}</p>
                      <h3 className={`fw-bold m-0 mt-2 ${kpi.color}`}>{kpi.value}</h3>
                    </div>
                  </div>
                ))}
              </div>

              {/* Charts Row */}
              <div className="row g-3 mb-4">
                <div className="col-lg-6">
                  <div className="content-card h-100">
                    <h5 className="card-title mb-3">Monthly Revenue & Growth</h5>
                    <div className="d-flex align-items-end gap-2" style={{ height: '180px' }}>
                      {(charts.monthlyCharts || []).map((m) => {
                        const maxRev = Math.max(...(charts.monthlyCharts || []).map((x) => x.revenue || 1), 1);
                        const heightPct = Math.max(8, Math.round(((m.revenue || 0) / maxRev) * 100));
                        return (
                          <div key={m.month} className="flex-grow-1 d-flex flex-column align-items-center justify-content-end h-100">
                            <small className="text-muted mb-1" style={{ fontSize: '0.68rem' }}>₹{m.revenue}</small>
                            <div className="w-100 rounded-top" style={{ height: `${heightPct}%`, background: 'linear-gradient(180deg, #ff2a2a, #8b0000)' }} />
                            <small className="text-silver mt-1" style={{ fontSize: '0.72rem' }}>{m.month}</small>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="col-lg-6">
                  <div className="content-card h-100">
                    <h5 className="card-title mb-3">7-Day Attendance Overview</h5>
                    <div className="d-flex align-items-end gap-2" style={{ height: '180px' }}>
                      {(charts.attendanceOverview || []).map((d, idx) => {
                        const maxAtt = Math.max(...(charts.attendanceOverview || []).map((x) => x.count || 1), 1);
                        const heightPct = Math.max(8, Math.round(((d.count || 0) / maxAtt) * 100));
                        return (
                          <div key={idx} className="flex-grow-1 d-flex flex-column align-items-center justify-content-end h-100">
                            <small className="text-muted mb-1" style={{ fontSize: '0.68rem' }}>{d.count}</small>
                            <div className="w-100 rounded-top" style={{ height: `${heightPct}%`, background: 'linear-gradient(180deg, #06b6d4, #0e7490)' }} />
                            <small className="text-silver mt-1" style={{ fontSize: '0.72rem' }}>{d.day}</small>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Plan Distribution & Recent Activities */}
              <div className="row g-3">
                <div className="col-lg-5">
                  <div className="content-card h-100">
                    <h5 className="card-title mb-3">Membership Plan Distribution</h5>
                    {(charts.planDistribution || []).length > 0 ? (
                      <div className="d-flex flex-column gap-3">
                        {charts.planDistribution.map((p) => (
                          <div key={p.plan}>
                            <div className="d-flex justify-content-between small mb-1">
                              <span className="text-white fw-bold">{p.plan}</span>
                              <span className="text-muted">{p.count} members ({p.percentage}%)</span>
                            </div>
                            <div className="progress" style={{ height: '8px', background: '#151a26' }}>
                              <div className="progress-bar bg-danger" style={{ width: `${p.percentage}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-muted small">No active member plans recorded yet.</p>
                    )}
                  </div>
                </div>

                <div className="col-lg-7">
                  <div className="content-card h-100">
                    <h5 className="card-title mb-3">Recent Branch Activities</h5>
                    {(dashboardData?.recentActivities || []).length > 0 ? (
                      <div className="d-flex flex-column gap-2">
                        {dashboardData.recentActivities.map((act) => (
                          <div key={act.id} className="p-2 px-3 rounded border border-dark d-flex justify-content-between align-items-center" style={{ background: '#0c1018' }}>
                            <div>
                              <strong className="text-white d-block" style={{ fontSize: '0.88rem' }}>{act.title}</strong>
                              <small className="text-muted">{act.description}</small>
                            </div>
                            <small className="text-muted">{new Date(act.time).toLocaleDateString()}</small>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-muted small">No recent activity yet.</p>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* =================== TAB 2: MEMBERS MANAGEMENT =================== */}
          {activeTab === 'Members' && (
            <div className="content-card">
              <div className="card-header-clean flex-wrap gap-3">
                <div>
                  <h3 className="card-title">Branch Members ({filteredMembers.length})</h3>
                  <p className="text-muted small m-0">Manage member profiles, trainers, RFID tags, and status</p>
                </div>
                <button
                  className="btn-red"
                  onClick={() => {
                    setEditingMember(null);
                    setMemberForm({
                      name: '', email: '', phone: '', gender: 'MALE', age: '', address: '',
                      emergencyContact: '', planType: 'MONTHLY', amountPaid: 1500, paymentMethod: 'UPI',
                      assignedTrainerId: '', assignedTrainerName: '',
                    });
                    setShowMemberModal(true);
                  }}
                >
                  <UserPlus size={16} /> Add New Member
                </button>
              </div>

              <div className="d-flex flex-wrap justify-content-between gap-2 mb-3">
                <div className="d-flex gap-2">
                  {['ALL', 'ACTIVE', 'INACTIVE'].map((f) => (
                    <button key={f} className={`btn btn-sm ${memberFilter === f ? 'btn-danger' : 'btn-outline-secondary border-dark text-white'}`} onClick={() => setMemberFilter(f)}>
                      {f}
                    </button>
                  ))}
                </div>
                <div className="search-box" style={{ maxWidth: '300px' }}>
                  <Search size={15} className="search-icon" />
                  <input type="text" className="search-input w-100" placeholder="Search member..." value={memberSearch} onChange={(e) => setMemberSearch(e.target.value)} />
                </div>
              </div>

              <div className="table-responsive">
                <table className="custom-table align-middle">
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th>Phone</th>
                      <th>Plan</th>
                      <th>Trainer</th>
                      <th>Expiry</th>
                      <th>Status</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMembers.map((m) => (
                      <tr key={m._id}>
                        <td>
                          <strong className="text-white d-block">{m.name}</strong>
                          <small className="text-muted">{m.email || m.gender}</small>
                        </td>
                        <td className="text-silver">{m.phone}</td>
                        <td><span className="badge badge-owner">{m.planType}</span></td>
                        <td className="text-muted small">{m.assignedTrainerName || 'Unassigned'}</td>
                        <td className="text-muted small">{m.endDate ? new Date(m.endDate).toLocaleDateString() : '—'}</td>
                        <td>
                          <span className={`badge ${m.status === 'ACTIVE' && !m.isBlocked ? 'badge-success' : 'badge-danger'}`}>
                            {m.isBlocked ? 'BLOCKED' : m.status}
                          </span>
                        </td>
                        <td className="text-end">
                          <button className="btn btn-sm btn-outline-info me-1" onClick={() => setViewMemberProfile(m)} title="View Profile"><Eye size={13} /></button>
                          <button
                            className="btn btn-sm btn-outline-secondary border-dark text-white me-1"
                            onClick={() => {
                              setEditingMember(m);
                              setMemberForm({ ...m, assignedTrainerId: m.assignedTrainerId || '' });
                              setShowMemberModal(true);
                            }}
                            title="Edit"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button className="btn btn-sm btn-outline-warning me-1" onClick={() => handleBlockMember(m)} title={m.isBlocked ? 'Unblock' : 'Block'}>
                            <Ban size={13} />
                          </button>
                          <button className="btn btn-sm btn-outline-danger border-0" onClick={() => handleDeleteMember(m)} title="Delete"><Trash2 size={13} /></button>
                        </td>
                      </tr>
                    ))}
                    {filteredMembers.length === 0 && (
                      <tr><td colSpan="7" className="text-center py-4 text-muted">No members found.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* =================== TAB 3: MEMBERSHIPS MANAGEMENT =================== */}
          {activeTab === 'Memberships' && (
            <div className="content-card">
              <div className="card-header-clean flex-wrap gap-3">
                <div>
                  <h3 className="card-title">Membership Plans & Renewals ({filteredMemberships.length})</h3>
                  <p className="text-muted small m-0">Monitor active, expired, and expiring memberships; renew plans instantly</p>
                </div>
              </div>

              <div className="d-flex flex-wrap gap-2 mb-3">
                {[
                  { id: 'ALL', label: 'All Memberships' },
                  { id: 'ACTIVE', label: 'Active Memberships' },
                  { id: 'EXPIRING_SOON', label: 'Expiring Soon (7d)' },
                  { id: 'EXPIRED', label: 'Expired Memberships' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    className={`btn btn-sm ${membershipFilter === tab.id ? 'btn-danger' : 'btn-outline-secondary border-dark text-white'}`}
                    onClick={() => setMembershipFilter(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="table-responsive">
                <table className="custom-table align-middle">
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th>Plan</th>
                      <th>Start Date</th>
                      <th>Expiry Date</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th className="text-end">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMemberships.map((m) => (
                      <tr key={m._id}>
                        <td className="text-white fw-bold">{m.name}</td>
                        <td><span className="badge badge-owner">{m.planType}</span></td>
                        <td className="text-muted small">{m.startDate ? new Date(m.startDate).toLocaleDateString() : '—'}</td>
                        <td className="text-silver small">{m.endDate ? new Date(m.endDate).toLocaleDateString() : '—'}</td>
                        <td className="text-success fw-bold">₹{m.amountPaid || 0}</td>
                        <td>
                          <span className={`badge ${m.status === 'ACTIVE' && (!m.endDate || new Date(m.endDate) > now) ? 'badge-success' : 'badge-danger'}`}>
                            {m.endDate && new Date(m.endDate) <= now ? 'EXPIRED' : m.status}
                          </span>
                        </td>
                        <td className="text-end">
                          <button className="btn btn-sm btn-danger" onClick={() => handleRenewMembership(m)}>
                            Renew Membership
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* =================== TAB 4: ATTENDANCE MANAGEMENT =================== */}
          {activeTab === 'Attendance' && (
            <div className="content-card">
              <div className="card-header-clean flex-wrap gap-3">
                <div>
                  <h3 className="card-title">Daily Attendance ({filteredAttendance.length})</h3>
                  <p className="text-muted small m-0">Manual member check-in, check-out, and attendance history</p>
                </div>
                <div className="d-flex gap-2">
                  <button className={`btn btn-sm ${attendanceFilter === 'TODAY' ? 'btn-danger' : 'btn-outline-secondary border-dark text-white'}`} onClick={() => setAttendanceFilter('TODAY')}>
                    Today's Attendance
                  </button>
                  <button className={`btn btn-sm ${attendanceFilter === 'ALL' ? 'btn-danger' : 'btn-outline-secondary border-dark text-white'}`} onClick={() => setAttendanceFilter('ALL')}>
                    Full History
                  </button>
                </div>
              </div>

              {/* Quick Manual Check-In Bar */}
              <div className="p-3 rounded border border-dark mb-3 d-flex flex-wrap align-items-center gap-2" style={{ background: '#0c1018' }}>
                <strong className="text-white small me-2">Quick Member Check-In:</strong>
                <select
                  className="input-athletic py-1"
                  style={{ maxWidth: '280px', paddingLeft: 10 }}
                  onChange={(e) => {
                    if (e.target.value) {
                      handleManualCheckIn(e.target.value);
                      e.target.value = '';
                    }
                  }}
                >
                  <option value="">-- Select Member to Check-In --</option>
                  {members.map((m) => (
                    <option key={m._id} value={m._id}>{m.name} ({m.phone})</option>
                  ))}
                </select>
              </div>

              <div className="table-responsive">
                <table className="custom-table align-middle">
                  <thead>
                    <tr>
                      <th>Member Name</th>
                      <th>Entry Time</th>
                      <th>Exit Time</th>
                      <th>Method</th>
                      <th>Status</th>
                      <th className="text-end">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAttendance.map((a) => (
                      <tr key={a._id}>
                        <td className="text-white fw-bold">{a.memberName}</td>
                        <td className="text-silver small">{new Date(a.timestamp).toLocaleString()}</td>
                        <td className="text-muted small">{a.checkOutTime ? new Date(a.checkOutTime).toLocaleTimeString() : 'Still Inside'}</td>
                        <td><span className="badge badge-owner">{a.type}</span></td>
                        <td><span className={`badge ${a.status === 'GRANTED' ? 'badge-success' : 'badge-danger'}`}>{a.status === 'GRANTED' ? 'PRESENT' : 'DENIED'}</span></td>
                        <td className="text-end">
                          {!a.checkOutTime && a.status === 'GRANTED' && (
                            <button className="btn btn-sm btn-outline-info" onClick={() => handleCheckOut(a._id)}>Check-Out</button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* =================== TAB 5: TRAINERS MANAGEMENT =================== */}
          {activeTab === 'Trainers' && (
            <div className="content-card">
              <div className="card-header-clean flex-wrap gap-3">
                <div>
                  <h3 className="card-title">Branch Trainers ({trainers.length})</h3>
                  <p className="text-muted small m-0">Specializations, schedules, salaries, and assigned member counts</p>
                </div>
                <button
                  className="btn-red"
                  onClick={() => {
                    setEditingTrainer(null);
                    setTrainerForm({ name: '', email: '', phone: '', specialization: 'Strength & Conditioning', experience: '3 Years', salary: 25000, availability: '06:00 AM - 02:00 PM', schedule: 'Mon - Sat' });
                    setShowTrainerModal(true);
                  }}
                >
                  <Plus size={16} /> Add Trainer
                </button>
              </div>

              <div className="table-responsive">
                <table className="custom-table align-middle">
                  <thead>
                    <tr>
                      <th>Trainer</th>
                      <th>Specialization</th>
                      <th>Schedule & Availability</th>
                      <th>Assigned Members</th>
                      <th>Salary</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trainers.map((t) => {
                      const assignedCount = members.filter((m) => m.assignedTrainerId === t._id).length;
                      return (
                        <tr key={t._id}>
                          <td>
                            <strong className="text-white d-block">{t.name}</strong>
                            <small className="text-muted">{t.phone} • {t.experience}</small>
                          </td>
                          <td><span className="badge badge-owner">{t.specialization}</span></td>
                          <td className="text-silver small">
                            <div>{t.availability}</div>
                            <small className="text-muted">{t.schedule}</small>
                          </td>
                          <td className="text-info fw-bold">{assignedCount} Members</td>
                          <td className="text-success fw-bold">₹{t.salary?.toLocaleString()}</td>
                          <td className="text-end">
                            <button
                              className="btn btn-sm btn-outline-secondary border-dark text-white me-1"
                              onClick={() => {
                                setEditingTrainer(t);
                                setTrainerForm(t);
                                setShowTrainerModal(true);
                              }}
                            >
                              <Edit2 size={13} />
                            </button>
                            <button
                              className="btn btn-sm btn-outline-danger border-0"
                              onClick={async () => {
                                await gymOwnerApi.delete(`/api/owner/branch-ops/trainers/${t._id}`);
                                loadAllData();
                              }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {trainers.length === 0 && (
                      <tr><td colSpan="6" className="text-center py-4 text-muted">No trainers added yet.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* =================== TAB 6: STAFF MANAGEMENT =================== */}
          {activeTab === 'Staff' && (
            <div className="content-card">
              <div className="card-header-clean flex-wrap gap-3">
                <div>
                  <h3 className="card-title">Branch Staff ({staff.length})</h3>
                  <p className="text-muted small m-0">Receptionists, accountants, cleaners & security (attendance & salary)</p>
                </div>
                <button
                  className="btn-red"
                  onClick={() => {
                    setEditingStaff(null);
                    setStaffForm({ name: '', email: '', phone: '', role: 'RECEPTIONIST', salary: 15000, shift: '08:00 AM - 05:00 PM' });
                    setShowStaffModal(true);
                  }}
                >
                  <Plus size={16} /> Add Staff
                </button>
              </div>

              <div className="d-flex flex-wrap gap-2 mb-3">
                {['ALL', 'RECEPTIONIST', 'ACCOUNTANT', 'CLEANER', 'SECURITY', 'OTHER'].map((r) => (
                  <button key={r} className={`btn btn-sm ${staffRoleFilter === r ? 'btn-danger' : 'btn-outline-secondary border-dark text-white'}`} onClick={() => setStaffRoleFilter(r)}>
                    {r}
                  </button>
                ))}
              </div>

              <div className="table-responsive">
                <table className="custom-table align-middle">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Role</th>
                      <th>Shift</th>
                      <th>Salary</th>
                      <th>Today Attendance</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {staff
                      .filter((s) => staffRoleFilter === 'ALL' || s.role === staffRoleFilter)
                      .map((s) => {
                        const todayStr = new Date().toISOString().slice(0, 10);
                        const todayRec = (s.attendanceRecords || []).find((r) => r.date === todayStr);
                        return (
                          <tr key={s._id}>
                            <td>
                              <strong className="text-white d-block">{s.name}</strong>
                              <small className="text-muted">{s.phone}</small>
                            </td>
                            <td><span className="badge badge-owner">{s.role}</span></td>
                            <td className="text-silver small">{s.shift}</td>
                            <td className="text-success fw-bold">₹{s.salary?.toLocaleString()}</td>
                            <td>
                              {todayRec ? (
                                <span className={`badge ${todayRec.status === 'PRESENT' ? 'badge-success' : 'badge-danger'}`}>{todayRec.status}</span>
                              ) : (
                                <div className="d-flex gap-1">
                                  <button className="btn btn-sm btn-outline-success py-0 px-2" onClick={() => handleMarkStaffAttendance(s._id, 'PRESENT')}>P</button>
                                  <button className="btn btn-sm btn-outline-danger py-0 px-2" onClick={() => handleMarkStaffAttendance(s._id, 'ABSENT')}>A</button>
                                </div>
                              )}
                            </td>
                            <td className="text-end">
                              <button
                                className="btn btn-sm btn-outline-secondary border-dark text-white me-1"
                                onClick={() => {
                                  setEditingStaff(s);
                                  setStaffForm(s);
                                  setShowStaffModal(true);
                                }}
                              >
                                <Edit2 size={13} />
                              </button>
                              <button
                                className="btn btn-sm btn-outline-danger border-0"
                                onClick={async () => {
                                  await gymOwnerApi.delete(`/api/owner/branch-ops/staff/${s._id}`);
                                  loadAllData();
                                }}
                              >
                                <Trash2 size={13} />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* =================== TABS 7-14 =================== */}
          {['Leads', 'Payments', 'Expenses', 'Products', 'Equipment', 'Reports', 'Notifications', 'Settings'].includes(activeTab) && (
            <BranchManagerOperationsTabs
              activeTab={activeTab}
              branch={branch}
              members={members}
              trainers={trainers}
              staff={staff}
              leads={leads}
              payments={payments}
              expenses={expenses}
              products={products}
              equipment={equipment}
              notifications={notifications}
              dashboardData={dashboardData}
              reloadAll={loadAllData}
            />
          )}
        </div>
      </main>

      {/* =================== MODAL: ADD / EDIT MEMBER =================== */}
      {showMemberModal && (
        <div className="custom-modal-backdrop" onClick={() => setShowMemberModal(false)}>
          <div className="custom-modal-card" style={{ maxWidth: '640px' }} onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h4 className="m-0 text-white">{editingMember ? 'Edit Member Profile' : 'Add New Branch Member'}</h4>
              <button className="btn text-white p-1" onClick={() => setShowMemberModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveMember} className="row g-3">
              <div className="col-md-6">
                <label className="label-athletic">Full Name *</label>
                <input type="text" className="input-athletic" style={{ paddingLeft: 12 }} value={memberForm.name} onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })} required />
              </div>
              <div className="col-md-6">
                <label className="label-athletic">Phone *</label>
                <input type="text" className="input-athletic" style={{ paddingLeft: 12 }} value={memberForm.phone} onChange={(e) => setMemberForm({ ...memberForm, phone: e.target.value })} required />
              </div>
              <div className="col-md-6">
                <label className="label-athletic">Email</label>
                <input type="email" className="input-athletic" style={{ paddingLeft: 12 }} value={memberForm.email} onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })} />
              </div>
              <div className="col-md-3">
                <label className="label-athletic">Gender</label>
                <select className="input-athletic" style={{ paddingLeft: 12 }} value={memberForm.gender} onChange={(e) => setMemberForm({ ...memberForm, gender: e.target.value })}>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              <div className="col-md-3">
                <label className="label-athletic">Age</label>
                <input type="number" className="input-athletic" style={{ paddingLeft: 12 }} value={memberForm.age} onChange={(e) => setMemberForm({ ...memberForm, age: e.target.value })} />
              </div>
              <div className="col-md-6">
                <label className="label-athletic">Membership Plan</label>
                <select className="input-athletic" style={{ paddingLeft: 12 }} value={memberForm.planType} onChange={(e) => setMemberForm({ ...memberForm, planType: e.target.value })}>
                  <option value="MONTHLY">Monthly</option>
                  <option value="QUARTERLY">Quarterly</option>
                  <option value="HALF_YEARLY">Half Yearly</option>
                  <option value="ANNUAL">Annual</option>
                  <option value="TRIAL">Trial</option>
                </select>
              </div>
              <div className="col-md-6">
                <label className="label-athletic">Amount Paid (₹)</label>
                <input type="number" className="input-athletic" style={{ paddingLeft: 12 }} value={memberForm.amountPaid} onChange={(e) => setMemberForm({ ...memberForm, amountPaid: Number(e.target.value) })} />
              </div>
              <div className="col-md-6">
                <label className="label-athletic">Assign Trainer</label>
                <select className="input-athletic" style={{ paddingLeft: 12 }} value={memberForm.assignedTrainerId} onChange={(e) => setMemberForm({ ...memberForm, assignedTrainerId: e.target.value })}>
                  <option value="">No Trainer Assigned</option>
                  {trainers.map((t) => (
                    <option key={t._id} value={t._id}>{t.name} ({t.specialization})</option>
                  ))}
                </select>
              </div>
              <div className="col-md-6">
                <label className="label-athletic">Emergency Contact</label>
                <input type="text" className="input-athletic" style={{ paddingLeft: 12 }} value={memberForm.emergencyContact} onChange={(e) => setMemberForm({ ...memberForm, emergencyContact: e.target.value })} />
              </div>
              <div className="col-12">
                <label className="label-athletic">Address</label>
                <input type="text" className="input-athletic" style={{ paddingLeft: 12 }} value={memberForm.address} onChange={(e) => setMemberForm({ ...memberForm, address: e.target.value })} />
              </div>
              <div className="col-12 d-flex justify-content-end gap-2 mt-3">
                <button type="button" className="btn btn-secondary-sm" onClick={() => setShowMemberModal(false)}>Cancel</button>
                <button type="submit" className="btn-red">{editingMember ? 'Update Member' : 'Register Member'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================== MODAL: VIEW MEMBER PROFILE =================== */}
      {viewMemberProfile && (
        <div className="custom-modal-backdrop" onClick={() => setViewMemberProfile(null)}>
          <div className="custom-modal-card" style={{ maxWidth: '580px' }} onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom border-dark">
              <h4 className="m-0 text-white">Member Profile: {viewMemberProfile.name}</h4>
              <button className="btn text-white p-1" onClick={() => setViewMemberProfile(null)}><X size={18} /></button>
            </div>
            <div className="row g-2 small">
              <div className="col-6"><span className="text-muted d-block">Phone</span><strong className="text-white">{viewMemberProfile.phone}</strong></div>
              <div className="col-6"><span className="text-muted d-block">Email</span><strong className="text-white">{viewMemberProfile.email || '—'}</strong></div>
              <div className="col-6"><span className="text-muted d-block">Gender / Age</span><strong className="text-white">{viewMemberProfile.gender} {viewMemberProfile.age ? `(${viewMemberProfile.age} yrs)` : ''}</strong></div>
              <div className="col-6"><span className="text-muted d-block">Joining Date</span><strong className="text-white">{new Date(viewMemberProfile.dateOfJoining || viewMemberProfile.createdAt).toLocaleDateString()}</strong></div>
              <div className="col-6"><span className="text-muted d-block">Plan</span><strong className="text-danger">{viewMemberProfile.planType}</strong></div>
              <div className="col-6"><span className="text-muted d-block">Expiry Date</span><strong className="text-white">{viewMemberProfile.endDate ? new Date(viewMemberProfile.endDate).toLocaleDateString() : '—'}</strong></div>
              <div className="col-6"><span className="text-muted d-block">Assigned Trainer</span><strong className="text-info">{viewMemberProfile.assignedTrainerName || 'Unassigned'}</strong></div>
              <div className="col-6"><span className="text-muted d-block">Emergency Contact</span><strong className="text-white">{viewMemberProfile.emergencyContact || '—'}</strong></div>
              <div className="col-12"><span className="text-muted d-block">Address</span><strong className="text-white">{viewMemberProfile.address || '—'}</strong></div>
            </div>
            <div className="d-flex justify-content-end mt-4">
              <button className="btn btn-secondary-sm" onClick={() => setViewMemberProfile(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* =================== MODAL: ADD / EDIT TRAINER =================== */}
      {showTrainerModal && (
        <div className="custom-modal-backdrop" onClick={() => setShowTrainerModal(false)}>
          <div className="custom-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h4 className="m-0 text-white">{editingTrainer ? 'Edit Trainer' : 'Add Branch Trainer'}</h4>
              <button className="btn text-white p-1" onClick={() => setShowTrainerModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveTrainer} className="row g-3">
              <div className="col-md-6">
                <label className="label-athletic">Full Name *</label>
                <input type="text" className="input-athletic" style={{ paddingLeft: 12 }} value={trainerForm.name} onChange={(e) => setTrainerForm({ ...trainerForm, name: e.target.value })} required />
              </div>
              <div className="col-md-6">
                <label className="label-athletic">Phone *</label>
                <input type="text" className="input-athletic" style={{ paddingLeft: 12 }} value={trainerForm.phone} onChange={(e) => setTrainerForm({ ...trainerForm, phone: e.target.value })} required />
              </div>
              <div className="col-md-6">
                <label className="label-athletic">Login Email *</label>
                <input type="email" className="input-athletic" style={{ paddingLeft: 12 }} value={trainerForm.email || ''} onChange={(e) => setTrainerForm({ ...trainerForm, email: e.target.value })} placeholder="trainer@gym.com" required />
              </div>
              <div className="col-md-6">
                <label className="label-athletic">{editingTrainer ? 'New Password (optional)' : 'Login Password *'}</label>
                <input type="password" className="input-athletic" style={{ paddingLeft: 12 }} value={trainerForm.password || ''} onChange={(e) => setTrainerForm({ ...trainerForm, password: e.target.value })} placeholder="Min 6 chars" required={!editingTrainer} />
              </div>
              <div className="col-md-6">
                <label className="label-athletic">Specialization</label>
                <input type="text" className="input-athletic" style={{ paddingLeft: 12 }} value={trainerForm.specialization} onChange={(e) => setTrainerForm({ ...trainerForm, specialization: e.target.value })} />
              </div>
              <div className="col-md-6">
                <label className="label-athletic">Experience</label>
                <input type="text" className="input-athletic" style={{ paddingLeft: 12 }} value={trainerForm.experience} onChange={(e) => setTrainerForm({ ...trainerForm, experience: e.target.value })} />
              </div>
              <div className="col-md-6">
                <label className="label-athletic">Salary (₹)</label>
                <input type="number" className="input-athletic" style={{ paddingLeft: 12 }} value={trainerForm.salary} onChange={(e) => setTrainerForm({ ...trainerForm, salary: Number(e.target.value) })} />
              </div>
              <div className="col-md-6">
                <label className="label-athletic">Availability</label>
                <input type="text" className="input-athletic" style={{ paddingLeft: 12 }} value={trainerForm.availability} onChange={(e) => setTrainerForm({ ...trainerForm, availability: e.target.value })} />
              </div>
              <div className="col-12 d-flex justify-content-end gap-2 mt-3">
                <button type="button" className="btn btn-secondary-sm" onClick={() => setShowTrainerModal(false)}>Cancel</button>
                <button type="submit" className="btn-red">Save Trainer</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================== MODAL: ADD / EDIT STAFF =================== */}
      {showStaffModal && (
        <div className="custom-modal-backdrop" onClick={() => setShowStaffModal(false)}>
          <div className="custom-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h4 className="m-0 text-white">{editingStaff ? 'Edit Staff' : 'Add Branch Staff'}</h4>
              <button className="btn text-white p-1" onClick={() => setShowStaffModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveStaff} className="row g-3">
              <div className="col-md-6">
                <label className="label-athletic">Full Name *</label>
                <input type="text" className="input-athletic" style={{ paddingLeft: 12 }} value={staffForm.name} onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })} required />
              </div>
              <div className="col-md-6">
                <label className="label-athletic">Phone *</label>
                <input type="text" className="input-athletic" style={{ paddingLeft: 12 }} value={staffForm.phone} onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })} required />
              </div>
              <div className="col-md-4">
                <label className="label-athletic">Role</label>
                <select className="input-athletic" style={{ paddingLeft: 12 }} value={staffForm.role} onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}>
                  <option value="RECEPTIONIST">Receptionist</option>
                  <option value="ACCOUNTANT">Accountant</option>
                  <option value="CLEANER">Cleaner</option>
                  <option value="SECURITY">Security</option>
                  <option value="OTHER">Other Employee</option>
                </select>
              </div>
              <div className="col-md-4">
                <label className="label-athletic">Salary (₹)</label>
                <input type="number" className="input-athletic" style={{ paddingLeft: 12 }} value={staffForm.salary} onChange={(e) => setStaffForm({ ...staffForm, salary: Number(e.target.value) })} />
              </div>
              <div className="col-md-4">
                <label className="label-athletic">Shift</label>
                <input type="text" className="input-athletic" style={{ paddingLeft: 12 }} value={staffForm.shift} onChange={(e) => setStaffForm({ ...staffForm, shift: e.target.value })} />
              </div>
              <div className="col-12 d-flex justify-content-end gap-2 mt-3">
                <button type="button" className="btn btn-secondary-sm" onClick={() => setShowStaffModal(false)}>Cancel</button>
                <button type="submit" className="btn-red">Save Staff</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BranchManagerDashboard;
