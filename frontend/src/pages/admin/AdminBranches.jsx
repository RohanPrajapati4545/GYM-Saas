import React, { useEffect, useState, useCallback } from 'react';
import adminApi from '../../services/adminApi';
import {
  GitBranch,
  Plus,
  Search,
  Filter,
  Eye,
  Edit2,
  Trash2,
  Loader2,
  X,
  Building2,
  MapPin,
  Clock,
  Phone,
  Mail,
  Users,
  CheckCircle2,
  Activity,
  Layers,
} from 'lucide-react';
import Swal from 'sweetalert2';

const AdminBranches = () => {
  const [branches, setBranches] = useState([]);
  const [gyms, setGyms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [gymFilter, setGymFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState(null);
  const [useCustomGymName, setUseCustomGymName] = useState(false);
  const [formData, setFormData] = useState({
    gymId: '',
    gymName: '',
    name: '',
    email: '',
    phone: '',
    city: '',
    state: '',
    address: '',
    status: 'ACTIVE',
    openingTime: '06:00 AM',
    closingTime: '10:00 PM',
    capacity: 350,
  });

  const fetchBranches = useCallback(async () => {
    setLoading(true);
    try {
      const response = await adminApi.get('/api/admin/branches', {
        params: {
          search,
          gymId: gymFilter !== 'ALL' ? gymFilter : undefined,
          status: statusFilter !== 'ALL' ? statusFilter : undefined,
          page: pagination.page,
          limit: pagination.limit,
        },
      });
      if (response.data?.success) {
        setBranches(response.data.data);
        if (response.data.pagination) {
          setPagination(response.data.pagination);
        }
      }
    } catch (error) {
      console.error('Failed to fetch branches:', error);
    } finally {
      setLoading(false);
    }
  }, [search, gymFilter, statusFilter, pagination.page, pagination.limit]);

  const fetchGyms = async () => {
    try {
      const response = await adminApi.get('/api/admin/gyms', { params: { limit: 100 } });
      if (response.data?.success && Array.isArray(response.data.data)) {
        setGyms(response.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch gyms for filter:', error);
    }
  };

  useEffect(() => {
    fetchBranches();
    fetchGyms();
  }, [fetchBranches]);

  const handleOpenAdd = () => {
    setSelectedBranch(null);
    const hasGyms = gyms.length > 0;
    setUseCustomGymName(!hasGyms);
    setFormData({
      gymId: hasGyms ? gyms[0]._id : '',
      gymName: hasGyms ? gyms[0].name : 'Ro-Fitness Central Franchise',
      name: '',
      email: '',
      phone: '',
      city: 'Mumbai',
      state: 'Maharashtra',
      address: '',
      status: 'ACTIVE',
      openingTime: '06:00 AM',
      closingTime: '10:00 PM',
      capacity: 350,
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (branch) => {
    setSelectedBranch(branch);
    setUseCustomGymName(false);
    setFormData({
      gymId: branch.gymId?._id || branch.gymId || '',
      gymName: branch.gymId?.name || '',
      name: branch.name || '',
      email: branch.email || '',
      phone: branch.phone || '',
      city: branch.city || '',
      state: branch.state || '',
      address: branch.address || '',
      status: branch.status || 'ACTIVE',
      openingTime: branch.openingTime || '06:00 AM',
      closingTime: branch.closingTime || '10:00 PM',
      capacity: branch.capacity || 350,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (selectedBranch) {
        await adminApi.put(`/api/admin/branches/${selectedBranch._id}`, formData);
        Swal.fire({
          title: 'Updated!',
          text: `Branch ${formData.name} updated successfully.`,
          icon: 'success',
          timer: 1500,
          showConfirmButton: false,
          background: '#10141d',
          color: '#fff',
        });
      } else {
        await adminApi.post('/api/admin/branches', formData);
        Swal.fire({
          title: 'Created!',
          text: `New facility branch "${formData.name}" dynamically registered.`,
          icon: 'success',
          timer: 1800,
          showConfirmButton: false,
          background: '#10141d',
          color: '#fff',
        });
      }
      setModalOpen(false);
      fetchBranches();
      fetchGyms();
    } catch (error) {
      Swal.fire({
        title: 'Error',
        text: error.response?.data?.message || 'Failed to save branch location',
        icon: 'error',
        background: '#10141d',
        color: '#fff',
      });
    }
  };

  const handleStatusChange = async (branchId, newStatus) => {
    try {
      await adminApi.patch(`/api/admin/branches/${branchId}/status`, { status: newStatus });
      fetchBranches();
    } catch (error) {
      Swal.fire({ title: 'Error', text: 'Failed to update branch status', icon: 'error', background: '#10141d', color: '#fff' });
    }
  };

  const handleDelete = (branch) => {
    Swal.fire({
      title: `Delete ${branch.name}?`,
      text: 'Are you sure you want to remove this branch location from the network?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ff2a2a',
      cancelButtonColor: '#1e2433',
      confirmButtonText: 'Yes, Delete',
      background: '#10141d',
      color: '#ffffff',
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await adminApi.delete(`/api/admin/branches/${branch._id}`);
          Swal.fire({ title: 'Deleted', text: 'Branch removed successfully', icon: 'success', timer: 1500, showConfirmButton: false, background: '#10141d', color: '#fff' });
          fetchBranches();
        } catch (error) {
          Swal.fire({ title: 'Error', text: 'Failed to delete branch', icon: 'error', background: '#10141d', color: '#fff' });
        }
      }
    });
  };

  // Quick stats
  const activeCount = branches.filter((b) => b.status === 'ACTIVE').length;
  const uniqueCities = [...new Set(branches.map((b) => b.city).filter(Boolean))].length;

  return (
    <div className="container-fluid p-0">
      {/* Header */}
      <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between mb-4 gap-3">
        <div>
          <h2 className="fw-bold m-0 font-hero" style={{ fontSize: '2.4rem' }}>
            FACILITY <span className="text-red">BRANCHES</span>
          </h2>
          <p className="text-muted m-0" style={{ fontSize: '0.9rem' }}>
            Multi-location gym network, operating schedules, capacity, and parent franchise integration
          </p>
        </div>
        <button onClick={handleOpenAdd} className="btn-red d-flex align-items-center gap-2">
          <Plus size={18} />
          <span>Add Dynamic Branch</span>
        </button>
      </div>

      {/* KPI Stats Bar */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-lg-3">
          <div className="content-card p-3 d-flex align-items-center gap-3">
            <div className="rounded p-3 text-white" style={{ backgroundColor: 'rgba(255,42,42,0.12)', border: '1px solid rgba(255,42,42,0.25)' }}>
              <GitBranch size={24} color="#ff2a2a" />
            </div>
            <div>
              <p className="text-muted m-0 small text-uppercase fw-semibold" style={{ letterSpacing: '0.05em' }}>Total Branches</p>
              <h3 className="fw-bold m-0 text-white">{pagination.total || branches.length}</h3>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3">
          <div className="content-card p-3 d-flex align-items-center gap-3">
            <div className="rounded p-3 text-white" style={{ backgroundColor: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.25)' }}>
              <CheckCircle2 size={24} color="#22c55e" />
            </div>
            <div>
              <p className="text-muted m-0 small text-uppercase fw-semibold" style={{ letterSpacing: '0.05em' }}>Active Facilities</p>
              <h3 className="fw-bold m-0 text-white">{activeCount} Operational</h3>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3">
          <div className="content-card p-3 d-flex align-items-center gap-3">
            <div className="rounded p-3 text-white" style={{ backgroundColor: 'rgba(6,182,212,0.12)', border: '1px solid rgba(6,182,212,0.25)' }}>
              <MapPin size={24} color="#06b6d4" />
            </div>
            <div>
              <p className="text-muted m-0 small text-uppercase fw-semibold" style={{ letterSpacing: '0.05em' }}>Cities Covered</p>
              <h3 className="fw-bold m-0 text-white">{uniqueCities || 1} Cities</h3>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3">
          <div className="content-card p-3 d-flex align-items-center gap-3">
            <div className="rounded p-3 text-white" style={{ backgroundColor: 'rgba(139,92,246,0.12)', border: '1px solid rgba(139,92,246,0.25)' }}>
              <Building2 size={24} color="#8b5cf6" />
            </div>
            <div>
              <p className="text-muted m-0 small text-uppercase fw-semibold" style={{ letterSpacing: '0.05em' }}>Parent Franchises</p>
              <h3 className="fw-bold m-0 text-white">{gyms.length || 1} Franchises</h3>
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="content-card mb-4 p-3">
        <div className="row g-3">
          <div className="col-12 col-md-5">
            <div className="input-athletic-wrapper">
              <Search className="input-icon-athletic" size={16} />
              <input
                type="text"
                className="input-athletic"
                placeholder="Search branches by name, city, phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="col-12 col-md-4">
            <select
              className="input-athletic"
              value={gymFilter}
              onChange={(e) => setGymFilter(e.target.value)}
            >
              <option value="ALL">All Parent Franchises</option>
              {gyms.map((g) => (
                <option key={g._id} value={g._id}>{g.name}</option>
              ))}
            </select>
          </div>
          <div className="col-12 col-md-3">
            <select
              className="input-athletic"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active Only</option>
              <option value="INACTIVE">Inactive Only</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="content-card p-4">
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-glow mb-3"></div>
            <p className="text-muted small text-uppercase">Loading branch network...</p>
          </div>
        ) : branches.length === 0 ? (
          <div className="text-center py-5 text-muted">
            <GitBranch size={42} className="mb-2 opacity-25" />
            <p className="m-0">No branches found. Click "+ Add Dynamic Branch" to register one.</p>
          </div>
        ) : (
          <>
            <div className="table-responsive">
              <table className="custom-table align-middle">
                <thead>
                  <tr>
                    <th>Branch Location</th>
                    <th>Parent Franchise</th>
                    <th>City & Address</th>
                    <th>Hours</th>
                    <th>Capacity</th>
                    <th>Status</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {branches.map((b) => (
                    <tr key={b._id}>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <div
                            className="rounded d-flex align-items-center justify-content-center text-white fw-bold"
                            style={{ width: '32px', height: '32px', backgroundColor: 'rgba(255,42,42,0.15)', border: '1px solid rgba(255,42,42,0.3)', color: '#ff4d4d' }}
                          >
                            <GitBranch size={16} />
                          </div>
                          <div>
                            <span className="fw-bold text-white d-block">{b.name}</span>
                            <span className="text-muted small">{b.email || 'No direct email'}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="badge" style={{ backgroundColor: 'rgba(255,255,255,0.06)', color: '#fff', border: '1px solid rgba(255,255,255,0.12)' }}>
                          <Building2 size={12} className="me-1" />
                          {b.gymId?.name || 'Ro-Fitness Central'}
                        </span>
                      </td>
                      <td className="text-muted small">
                        <div><strong className="text-white">{b.city || 'Mumbai'}</strong>, {b.state || 'MH'}</div>
                        <span className="text-secondary" style={{ fontSize: '0.75rem' }}>{b.address || 'Address unlisted'}</span>
                      </td>
                      <td className="text-muted small" style={{ whiteSpace: 'nowrap' }}>
                        <div className="d-flex align-items-center gap-1">
                          <Clock size={12} className="text-secondary" />
                          <span>{b.openingTime || '06:00 AM'} - {b.closingTime || '10:00 PM'}</span>
                        </div>
                      </td>
                      <td>
                        <span className="text-white fw-bold small">{b.capacity || 300} members</span>
                      </td>
                      <td>
                        <div className="dropdown">
                          <button
                            className={`badge border-0 dropdown-toggle ${b.status === 'ACTIVE' ? 'badge-success' : 'badge-danger'}`}
                            type="button"
                            data-bs-toggle="dropdown"
                          >
                            {b.status}
                          </button>
                          <ul className="dropdown-menu dropdown-menu-dark" style={{ backgroundColor: '#151a26' }}>
                            <li><button className="dropdown-item" onClick={() => handleStatusChange(b._id, 'ACTIVE')}>Set ACTIVE</button></li>
                            <li><button className="dropdown-item" onClick={() => handleStatusChange(b._id, 'INACTIVE')}>Set INACTIVE</button></li>
                          </ul>
                        </div>
                      </td>
                      <td className="text-end">
                        <div className="d-flex justify-content-end gap-1">
                          <button onClick={() => handleOpenEdit(b)} className="btn btn-sm btn-outline-warning p-1" title="Edit Branch">
                            <Edit2 size={16} />
                          </button>
                          <button onClick={() => handleDelete(b)} className="btn btn-sm btn-outline-danger p-1" title="Delete Branch">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {pagination.totalPages > 1 && (
              <div className="d-flex justify-content-between align-items-center mt-3 pt-3 border-top border-dark">
                <div className="text-muted" style={{ fontSize: '0.85rem' }}>
                  Showing {branches.length} of {pagination.total} branches
                </div>
                <div className="d-flex gap-2">
                  <button
                    className="btn btn-secondary-sm"
                    disabled={pagination.page <= 1}
                    onClick={() => setPagination((prev) => ({ ...prev, page: prev.page - 1 }))}
                  >
                    Previous
                  </button>
                  <button
                    className="btn btn-secondary-sm"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => setPagination((prev) => ({ ...prev, page: prev.page + 1 }))}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Dynamic Branch Creation / Edit Modal */}
      {modalOpen && (
        <div className="custom-modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="custom-modal-card" style={{ maxWidth: '680px' }} onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom border-dark">
              <div className="d-flex align-items-center gap-2">
                <GitBranch size={20} color="#ff2a2a" />
                <h4 className="m-0 font-display">{selectedBranch ? 'Edit Facility Branch' : 'Add Dynamic Branch Location'}</h4>
              </div>
              <button className="btn text-muted p-1" onClick={() => setModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="row g-3">
                {/* Franchise Selection or Custom Typing */}
                <div className="col-12">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <label className="form-label text-muted m-0 small">Parent Franchise *</label>
                    <button
                      type="button"
                      className="btn btn-link p-0 text-decoration-none small text-red"
                      onClick={() => setUseCustomGymName(!useCustomGymName)}
                    >
                      {useCustomGymName ? '← Select Existing Franchise' : '+ Or Enter Franchise Name'}
                    </button>
                  </div>

                  {useCustomGymName || gyms.length === 0 ? (
                    <input
                      type="text"
                      className="input-athletic"
                      placeholder="e.g. Ro-Fitness Downtown Franchise"
                      value={formData.gymName}
                      onChange={(e) => setFormData({ ...formData, gymName: e.target.value })}
                      required
                    />
                  ) : (
                    <select
                      className="input-athletic"
                      value={formData.gymId}
                      onChange={(e) => setFormData({ ...formData, gymId: e.target.value })}
                      required
                    >
                      <option value="">Select Parent Franchise</option>
                      {gyms.map((g) => (
                        <option key={g._id} value={g._id}>{g.name}</option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="col-12 col-md-6">
                  <label className="form-label text-muted small">Branch Location Name *</label>
                  <input
                    type="text"
                    className="input-athletic"
                    placeholder="e.g. Andheri West Mega Hub"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>

                <div className="col-12 col-md-6">
                  <label className="form-label text-muted small">Branch Email</label>
                  <input
                    type="email"
                    className="input-athletic"
                    placeholder="branch@rofitness.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>

                <div className="col-12 col-md-6">
                  <label className="form-label text-muted small">Phone / Contact</label>
                  <input
                    type="text"
                    className="input-athletic"
                    placeholder="+91 98765 43210"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>

                <div className="col-12 col-md-6">
                  <label className="form-label text-muted small">Max Member Capacity</label>
                  <input
                    type="number"
                    className="input-athletic"
                    placeholder="350"
                    value={formData.capacity}
                    onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                  />
                </div>

                <div className="col-12 col-md-6">
                  <label className="form-label text-muted small">City *</label>
                  <input
                    type="text"
                    className="input-athletic"
                    placeholder="e.g. Mumbai"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    required
                  />
                </div>

                <div className="col-12 col-md-6">
                  <label className="form-label text-muted small">State</label>
                  <input
                    type="text"
                    className="input-athletic"
                    placeholder="e.g. Maharashtra"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                  />
                </div>

                <div className="col-12 col-md-6">
                  <label className="form-label text-muted small">Opening Hours</label>
                  <input
                    type="text"
                    className="input-athletic"
                    placeholder="06:00 AM"
                    value={formData.openingTime}
                    onChange={(e) => setFormData({ ...formData, openingTime: e.target.value })}
                  />
                </div>

                <div className="col-12 col-md-6">
                  <label className="form-label text-muted small">Closing Hours</label>
                  <input
                    type="text"
                    className="input-athletic"
                    placeholder="10:00 PM"
                    value={formData.closingTime}
                    onChange={(e) => setFormData({ ...formData, closingTime: e.target.value })}
                  />
                </div>

                <div className="col-12">
                  <label className="form-label text-muted small">Street Address</label>
                  <input
                    type="text"
                    className="input-athletic"
                    placeholder="Floor 2, Crystal Plaza, Link Road"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  />
                </div>
              </div>

              <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top border-dark">
                <button type="button" className="btn btn-secondary-sm" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary-sm">
                  {selectedBranch ? 'Save Branch' : 'Register Dynamic Branch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminBranches;
