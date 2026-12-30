import React, { useState, useEffect, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { clearAuth } from '../../store/slices/authSlice';
import DynamicLogo from '../../components/DynamicLogo';
import gymOwnerApi from '../../services/gymOwnerApi';
import Swal from 'sweetalert2';
import {
  LayoutDashboard,
  Users,
  CalendarCheck2,
  Award,
  Clock,
  LogOut,
  Menu,
  X,
  RefreshCw,
  ChevronRight,
  Phone,
  Mail,
  Dumbbell,
} from 'lucide-react';

const SIDEBAR_ITEMS = [
  { id: 'Overview', label: 'Trainer Overview', icon: LayoutDashboard },
  { id: 'Members', label: 'Assigned Members', icon: Users },
  { id: 'Attendance', label: 'Member Attendance', icon: CalendarCheck2 },
  { id: 'Profile', label: 'Schedule & Profile', icon: Award },
];

const TrainerDashboard = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);

  const [activeTab, setActiveTab] = useState('Overview');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await gymOwnerApi.get('/api/owner/trainer-auth/dashboard');
      if (res.data?.success) {
        setData(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load trainer dashboard:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleLogout = () => {
    Swal.fire({
      title: 'Logout?',
      text: 'Are you sure you want to end your Trainer session?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#ff2a2a',
      cancelButtonColor: '#1e2433',
      confirmButtonText: 'Yes, Logout',
      background: '#000000',
      color: '#ffffff',
    }).then((result) => {
      if (result.isConfirmed) {
        localStorage.removeItem('token');
        dispatch(clearAuth());
        navigate('/', { replace: true });
      }
    });
  };

  const trainer = data?.trainer || user || {};
  const branch = data?.branch || { name: user?.branchName || 'Assigned Branch' };
  const assignedMembers = data?.assignedMembers || [];
  const memberAttendance = data?.memberAttendance || [];
  const activeMembersCount = assignedMembers.filter((m) => m.status === 'ACTIVE' && !m.isBlocked).length;
  const isSubscriptionExpired = Boolean(data?.isSubscriptionExpired);

  if (!loading && isSubscriptionExpired) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center p-4" style={{ backgroundColor: '#000000', color: '#ffffff' }}>
        <div className="content-card text-center p-4 p-md-5" style={{ maxWidth: '540px', borderColor: 'rgba(255, 42, 42, 0.5)' }}>
          <Dumbbell size={52} className="text-red mb-3" />
          <h2 className="fw-bold text-white mb-2">Trainer Workspace Locked</h2>
          <p className="text-silver mb-4" style={{ fontSize: '0.95rem', lineHeight: 1.6 }}>
            Your Gym Owner&apos;s subscription or free trial has expired. Please contact your Gym Owner to renew the plan so you can access your trainees and schedule again.
          </p>
          <div className="d-flex justify-content-center gap-2">
            <button onClick={loadDashboard} className="btn btn-outline-light btn-sm px-3">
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

  return (
    <div className="dashboard-layout">
      {/* Desktop Sidebar */}
      <aside className="dashboard-sidebar d-none d-lg-flex">
        <div className="sidebar-brand">
          <DynamicLogo size="medium" subtitle="TRAINER WORKSPACE" />
        </div>

        <div className="sidebar-user-preview">
          <div className="user-avatar-small">
            {trainer?.name ? trainer.name.slice(0, 2).toUpperCase() : 'TR'}
          </div>
          <div className="user-meta-small">
            <p className="user-name-small">{trainer?.name || 'Trainer'}</p>
            <div className="d-flex align-items-center gap-1 mt-1 flex-wrap">
              <span className="user-role-badge">TRAINER</span>
              <span className="badge bg-danger text-white" style={{ fontSize: '0.62rem' }}>
                {branch?.name || 'Branch'}
              </span>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <p className="nav-group-title">TRAINER PORTAL</p>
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
          style={{ backgroundColor: 'rgba(0,0,0,0.85)' }}
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div
            className="position-absolute top-0 start-0 h-100 d-flex flex-column p-3"
            style={{ width: 'min(280px, 85vw)', backgroundColor: '#000000', borderRight: '1px solid rgba(255,255,255,0.12)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom border-dark">
              <DynamicLogo size="small" subtitle="TRAINER PORTAL" />
              <button className="btn text-white p-1" onClick={() => setMobileDrawerOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <nav className="d-flex flex-column gap-1 flex-grow-1">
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
            <div className="pt-3 border-top border-dark">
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
                Branch: <strong className="text-white">{branch?.name}</strong> • Specialization:{' '}
                <strong className="text-red">{trainer?.specialization || 'Fitness Coach'}</strong>
              </p>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2">
            <button
              className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-2 text-white border-dark"
              onClick={loadDashboard}
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              <span className="d-none d-sm-inline">Sync</span>
            </button>
            <div className="user-profile-pill">
              <div className="user-avatar-circle">{trainer?.name ? trainer.name[0].toUpperCase() : 'T'}</div>
              <div className="user-profile-details">
                <span className="user-profile-name">{trainer?.name || 'Trainer'}</span>
                <span className="user-profile-email">{trainer?.email}</span>
              </div>
            </div>
          </div>
        </header>

        <div className="dashboard-content-wrapper">
          {activeTab === 'Overview' && (
            <>
              <div className="row g-3 mb-4">
                <div className="col-6 col-md-3">
                  <div className="content-card p-3">
                    <p className="text-muted small text-uppercase fw-bold m-0" style={{ fontSize: '0.72rem' }}>Assigned Members</p>
                    <h3 className="text-white fw-bold m-0 mt-2">{assignedMembers.length}</h3>
                  </div>
                </div>
                <div className="col-6 col-md-3">
                  <div className="content-card p-3">
                    <p className="text-muted small text-uppercase fw-bold m-0" style={{ fontSize: '0.72rem' }}>Active Trainees</p>
                    <h3 className="text-red fw-bold m-0 mt-2">{activeMembersCount}</h3>
                  </div>
                </div>
                <div className="col-6 col-md-3">
                  <div className="content-card p-3">
                    <p className="text-muted small text-uppercase fw-bold m-0" style={{ fontSize: '0.72rem' }}>Shift Timing</p>
                    <h6 className="text-white fw-bold m-0 mt-2">{trainer?.availability || '06:00 AM - 02:00 PM'}</h6>
                  </div>
                </div>
                <div className="col-6 col-md-3">
                  <div className="content-card p-3">
                    <p className="text-muted small text-uppercase fw-bold m-0" style={{ fontSize: '0.72rem' }}>Recent Check-Ins</p>
                    <h3 className="text-white fw-bold m-0 mt-2">{memberAttendance.length}</h3>
                  </div>
                </div>
              </div>

              <div className="content-card">
                <h5 className="card-title mb-3">My Assigned Trainees ({assignedMembers.length})</h5>
                {assignedMembers.length > 0 ? (
                  <div className="table-responsive">
                    <table className="custom-table align-middle">
                      <thead>
                        <tr>
                          <th>Member</th>
                          <th>Phone</th>
                          <th>Plan</th>
                          <th>Expiry</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {assignedMembers.map((m) => (
                          <tr key={m._id}>
                            <td className="text-white fw-bold">{m.name}</td>
                            <td className="text-silver">{m.phone}</td>
                            <td><span className="badge badge-owner">{m.planType}</span></td>
                            <td className="text-muted small">{m.endDate ? new Date(m.endDate).toLocaleDateString() : '—'}</td>
                            <td><span className={`badge ${m.status === 'ACTIVE' ? 'badge-success' : 'badge-danger'}`}>{m.status}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-muted small m-0">No members are assigned to you yet. Your Gym Owner or Branch Manager can assign members to you.</p>
                )}
              </div>
            </>
          )}

          {activeTab === 'Members' && (
            <div className="content-card">
              <h4 className="card-title mb-3">Assigned Members Directory ({assignedMembers.length})</h4>
              <div className="table-responsive">
                <table className="custom-table align-middle">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Phone</th>
                      <th>Gender</th>
                      <th>Plan</th>
                      <th>Joining Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assignedMembers.map((m) => (
                      <tr key={m._id}>
                        <td>
                          <strong className="text-white d-block">{m.name}</strong>
                          <small className="text-muted">{m.email || '—'}</small>
                        </td>
                        <td className="text-silver">{m.phone}</td>
                        <td className="text-muted">{m.gender}</td>
                        <td><span className="badge badge-owner">{m.planType}</span></td>
                        <td className="text-muted small">{new Date(m.dateOfJoining || m.createdAt).toLocaleDateString()}</td>
                        <td><span className={`badge ${m.status === 'ACTIVE' ? 'badge-success' : 'badge-danger'}`}>{m.status}</span></td>
                      </tr>
                    ))}
                    {assignedMembers.length === 0 && (
                      <tr><td colSpan="6" className="text-center py-4 text-muted">No members assigned yet.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'Attendance' && (
            <div className="content-card">
              <h4 className="card-title mb-3">Trainee Attendance Logs ({memberAttendance.length})</h4>
              <div className="table-responsive">
                <table className="custom-table align-middle">
                  <thead>
                    <tr>
                      <th>Member Name</th>
                      <th>Check-In Time</th>
                      <th>Check-Out Time</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {memberAttendance.map((a) => (
                      <tr key={a._id}>
                        <td className="text-white fw-bold">{a.memberName}</td>
                        <td className="text-silver small">{new Date(a.timestamp).toLocaleString()}</td>
                        <td className="text-muted small">{a.checkOutTime ? new Date(a.checkOutTime).toLocaleTimeString() : 'Active'}</td>
                        <td><span className={`badge ${a.status === 'GRANTED' ? 'badge-success' : 'badge-danger'}`}>{a.status}</span></td>
                      </tr>
                    ))}
                    {memberAttendance.length === 0 && (
                      <tr><td colSpan="4" className="text-center py-4 text-muted">No attendance records for your assigned trainees yet.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'Profile' && (
            <div className="content-card" style={{ maxWidth: '680px' }}>
              <h4 className="card-title mb-3">Trainer Profile & Schedule</h4>
              <div className="row g-3 small">
                <div className="col-md-6">
                  <span className="text-muted d-block">Full Name</span>
                  <strong className="text-white">{trainer?.name}</strong>
                </div>
                <div className="col-md-6">
                  <span className="text-muted d-block">Email</span>
                  <strong className="text-white">{trainer?.email}</strong>
                </div>
                <div className="col-md-6">
                  <span className="text-muted d-block">Phone</span>
                  <strong className="text-white">{trainer?.phone || '—'}</strong>
                </div>
                <div className="col-md-6">
                  <span className="text-muted d-block">Assigned Branch</span>
                  <strong className="text-red">{branch?.name}</strong>
                </div>
                <div className="col-md-6">
                  <span className="text-muted d-block">Specialization</span>
                  <strong className="text-white">{trainer?.specialization || 'General Fitness'}</strong>
                </div>
                <div className="col-md-6">
                  <span className="text-muted d-block">Experience</span>
                  <strong className="text-white">{trainer?.experience || '—'}</strong>
                </div>
                <div className="col-md-6">
                  <span className="text-muted d-block">Availability</span>
                  <strong className="text-white">{trainer?.availability || '—'}</strong>
                </div>
                <div className="col-md-6">
                  <span className="text-muted d-block">Weekly Schedule</span>
                  <strong className="text-white">{trainer?.schedule || 'Mon - Sat'}</strong>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default TrainerDashboard;
