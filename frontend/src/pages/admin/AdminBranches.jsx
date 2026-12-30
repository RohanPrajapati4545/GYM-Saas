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
  Phone,
  Mail,
  MapPin,
  Clock,
  CheckCircle2,
  Activity,
  Layers,
  Sparkles,
  RefreshCw,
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
  const [isCreatingNewGym, setIsCreatingNewGym] = useState(false);
  const [formData, setFormData] = useState({
    gymId: '',
    customGymName: '',
    name: '',
    email: '',
    phone: '',
    city: '',
    state: '',
    address: '',
    status: 'ACTIVE',
    openingTime: '06:00 AM',
    closingTime: '10:00 PM',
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
        setPagination(response.data.pagination);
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
    setIsCreatingNewGym(gyms.length === 0);
    setFormData({
      gymId: gyms[0]?._id || '',
      customGymName: gyms.length === 0 ? 'Ro-Fitness Flagship Hub' : '',
      name: '',
      email: '',
      phone: '',
      city: 'Mumbai',
      state: 'Maharashtra',
      address: '',
      status: 'ACTIVE',
      openingTime: '06:00 AM',
      closingTime: '10:00 PM',
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (branch) => {
    setSelectedBranch(branch);
    setIsCreatingNewGym(false);
    setFormData({
      gymId: branch.gymId?._id || branch.gymId || '',
      customGymName: '',
      name: branch.name || '',
      email: branch.email || '',
      phone: branch.phone || '',
      city: branch.city || '',
      state: branch.state || '',
      address: branch.address || '',
      status: branch.status || 'ACTIVE',
      openingTime: branch.openingTime || '06:00 AM',
      closingTime: branch.closingTime || '10:00 PM',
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
          text: 'Branch facility updated successfully',
          icon: 'success',
          timer: 1500,
          showConfirmButton: false,
          background: '#10141d',
          color: '#fff',
        });
      } else {
        await adminApi.post('/api/admin/branches', formData);
        Swal.fire({
          title: 'Branch Integrated!',
          text: 'New facility branch registered with dynamic franchise link',
          icon: 'success',
          timer: 1500,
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
        title: 'Integration Error',
        text: error.response?.data?.message || 'Failed to save branch facility',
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
      Swal.fire({
        title: 'Error',
        text: 'Failed to update branch status',
        icon: 'error',
        background: '#10141d',
        color: '#fff',
      });
    }
  };

  const handleDelete = (branch) => {
    Swal.fire({
      title: `Delete ${branch.name}?`,
      text: 'Are you sure you want to remove this branch facility from the active platform network?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ff2a2a',
      cancelButtonColor: '#1e2433',
      confirmButtonText: 'Yes, Delete Branch',
      cancelButtonText: 'Cancel',
      background: '#10141d',
      color: '#ffffff',
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await adminApi.delete(`/api/admin/branches/${branch._id}`);
          Swal.fire({
            title: 'Deleted',
            text: 'Branch facility removed',
            icon: 'success',
            timer: 1500,
            showConfirmButton: false,
            background: '#10141d',
            color: '#fff',
          });
          fetchBranches();
        } catch (error) {
          Swal.fire({
            title: 'Error',
            text: 'Failed to delete branch',
            icon: 'error',
            background: '#10141d',
            color: '#fff',
          });
        }
      }
    });
  };

  const activeCount = branches.filter((b) => b.status === 'ACTIVE').length;
  const uniqueCities = [...new Set(branches.map((b) => b.city).filter(Boolean))].length;

  return (
    <div className="container-fluid p-0">
      {/* Header */}
      <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between mb-4 gap-3">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1">
            <span className="badge badge-red text-uppercase" style={{ letterSpacing: '0.08em' }}>
              MULTI-TENANT FRANCHISE
            </span>
            <span className="text-secondary small">• Facility Network</span>
          </div>
          <h2 className="fw-bold m-0 font-hero" style={{ fontSize: '2.4rem' }}>
            FACILITY <span className="text-red">BRANCHES</span>
          </h2>
          <p className="text-muted m-0" style={{ fontSize: '0.9rem' }}>
            Dynamic multi-location gym network, operational hours, franchise routing, and managers
          </p>
        </div>
        <div className="d-flex align-items-center gap-2">
          <button onClick={fetchBranches} className="btn btn-outline-secondary btn-sm border-dark text-white">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
          <button onClick={handleOpenAdd} className="btn-red">
            <Plus size={18} /> Add Branch
          </button>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-lg-3">
          <div className="content-card p-3 d-flex align-items-center justify-content-between">
            <div>
              <p className="text-secondary small m-0 text-uppercase fw-bold" style={{ fontSize: '0.72rem' }}>Total Branches</p>
              <h3 className="text-white fw-bold m-0 mt-1">{pagination.total || branches.length}</h3>
            </div>
            <div className="p-2 rounded bg-danger bg-opacity-10 text-danger">
              <GitBranch size={24} />
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3">
          <div className="content-card p-3 d-flex align-items-center justify-content-between">
            <div>
              <p className="text-secondary small m-0 text-uppercase fw-bold" style={{ fontSize: '0.72rem' }}>Active Facilities</p>
              <h3 className="text-success fw-bold m-0 mt-1">{activeCount}</h3>
            </div>
            <div className="p-2 rounded bg-success bg-opacity-10 text-success">
              <CheckCircle2 size={24} />
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3">
          <div className="content-card p-3 d-flex align-items-center justify-content-between">
            <div>
              <p className="text-secondary small m-0 text-uppercase fw-bold" style={{ fontSize: '0.72rem' }}>Operating Cities</p>
              <h3 className="text-info fw-bold m-0 mt-1">{uniqueCities || 1}</h3>
            </div>
            <div className="p-2 rounded bg-info bg-opacity-10 text-info">
              <MapPin size={24} />
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3">
          <div className="content-card p-3 d-flex align-items-center justify-content-between">
            <div>
              <p className="text-secondary small m-0 text-uppercase fw-bold" style={{ fontSize: '0.72rem' }}>Dynamic Sync Engine</p>
              <h3 className="text-warning fw-bold m-0 mt-1" style={{ fontSize: '1.2rem' }}>CONNECTED</h3>
            </div>
            <div className="p-2 rounded bg-warning bg-opacity-10 text-warning">
              <Activity size={24} />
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
              <option value="ALL">All Parent Franchise Gyms</option>
              {gyms.map((g) => (
                <option key={g._id} value={g._id}>
                  {g.name}
                </option>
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
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
            </select>
          </div>
        </div>
      </div>

      {/* Branches Table */}
      <div className="content-card">
        {loading ? (
          <div className="d-flex justify-content-center p-5">
            <Loader2 className="animate-spin text-red" size={32} />
          </div>
        ) : branches.length === 0 ? (
          <div className="text-center py-5 text-muted">
            <GitBranch size={48} className="mb-3 opacity-50" />
            <h5>No Branches Found</h5>
            <p className="small">Click "Add Branch" to dynamically create your first facility branch.</p>
            <button onClick={handleOpenAdd} className="btn-red mt-2">
              <Plus size={16} /> Create First Branch
            </button>
          </div>
        ) : (
          <>
            <div className="table-responsive">
              <table className="custom-table align-middle">
                <thead>
                  <tr>
                    <th>Branch Facility</th>
                    <th>Parent Franchise</th>
                    <th>Created By / Account</th>
                    <th>City & Address</th>
                    <th>Contact</th>
                    <th>Operating Hours</th>
                    <th>Status</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {branches.map((b) => (
                    <tr key={b._id}>
                      <td className="fw-bold text-white fs-6">
                        <div className="d-flex align-items-center gap-2">
                          <div
                            className="rounded d-flex align-items-center justify-content-center text-white fw-bold"
                            style={{ width: '32px', height: '32px', backgroundColor: '#181f2f', border: '1px solid rgba(255,255,255,0.1)' }}
                          >
                            <GitBranch size={16} className="text-red" />
                          </div>
                          <div>
                            <div>{b.name}</div>
                            <small className="text-muted" style={{ fontSize: '0.72rem' }}>
                              ID: {b._id.slice(-6)}
                            </small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-info">{b.gymId?.name || 'Ro-Fitness Flagship Hub'}</span>
                      </td>
                      <td>
                        <div className="text-white fw-semibold" style={{ fontSize: '0.84rem' }}>
                          {b.gymId?.ownerName || (b.sourceService === 'GYM_OWNER_SERVICE' ? b.gymId?.name : 'Super Admin')}
                        </div>
                        <small className="text-muted" style={{ fontSize: '0.72rem' }}>
                          {b.gymId?.ownerEmail || b.gymId?.email || 'admin@gymsaas.com'}
                        </small>
                      </td>
                      <td>
                        <div className="text-white">{b.city || 'Central Location'}</div>
                        <small className="text-muted">{b.address || 'Standard Campus'}</small>
                      </td>
                      <td>
                        <div style={{ fontSize: '0.84rem' }}>{b.phone || '—'}</div>
                        <small className="text-muted">{b.email || '—'}</small>
                      </td>
                      <td>
                        <div className="text-silver" style={{ fontSize: '0.82rem' }}>
                          <Clock size={12} className="me-1 text-muted" />
                          {b.openingTime || '06:00 AM'} - {b.closingTime || '10:00 PM'}
                        </div>
                      </td>
                      <td>
                        <button
                          className={`badge border-0 ${
                            b.status === 'ACTIVE'
                              ? 'bg-success bg-opacity-25 text-success border border-success'
                              : 'bg-danger bg-opacity-25 text-danger border border-danger'
                          }`}
                          style={{ cursor: 'pointer', padding: '4px 10px', fontSize: '0.75rem' }}
                          onClick={() => handleStatusChange(b._id, b.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE')}
                          title="Click to toggle status"
                        >
                          {b.status} ⇄
                        </button>
                      </td>
                      <td className="text-end">
                        <div className="d-flex justify-content-end gap-1">
                          <button
                            onClick={() => handleOpenEdit(b)}
                            className="btn btn-sm btn-outline-warning p-1 px-2"
                            title="Edit Branch"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            onClick={() => handleDelete(b)}
                            className="btn btn-sm btn-outline-danger p-1 px-2"
                            title="Delete Branch"
                          >
                            <Trash2 size={14} />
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

      {/* Dynamic Branch Creation & Edit Modal */}
      {modalOpen && (
        <div className="custom-modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="custom-modal-card" style={{ maxWidth: '640px' }} onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom border-dark">
              <div className="d-flex align-items-center gap-2">
                <GitBranch size={20} className="text-red" />
                <h4 className="m-0 font-display">
                  {selectedBranch ? 'Edit Facility Branch' : 'Add New Facility Branch'}
                </h4>
              </div>
              <button className="btn text-muted p-1" onClick={() => setModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="row g-3">
                {/* Parent Gym Selection or Inline Creation */}
                <div className="col-12">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <label className="form-label text-muted m-0 small fw-bold">Parent Franchise Gym *</label>
                    {!selectedBranch && (
                      <button
                        type="button"
                        className="btn btn-link p-0 text-red text-decoration-none small"
                        style={{ fontSize: '0.78rem' }}
                        onClick={() => setIsCreatingNewGym(!isCreatingNewGym)}
                      >
                        {isCreatingNewGym ? '← Select Existing Gym' : '+ Create New Gym Inline'}
                      </button>
                    )}
                  </div>

                  {isCreatingNewGym ? (
                    <input
                      type="text"
                      className="input-athletic"
                      placeholder="e.g. Ro-Fitness Downtown Flagship"
                      value={formData.customGymName}
                      onChange={(e) => setFormData({ ...formData, customGymName: e.target.value })}
                      required
                    />
                  ) : (
                    <select
                      className="input-athletic"
                      value={formData.gymId}
                      onChange={(e) => setFormData({ ...formData, gymId: e.target.value })}
                    >
                      {gyms.length === 0 ? (
                        <option value="">Default Primary Gym (Auto-Provisioned)</option>
                      ) : (
                        gyms.map((g) => (
                          <option key={g._id} value={g._id}>
                            {g.name} ({g.city || 'Central'})
                          </option>
                        ))
                      )}
                    </select>
                  )}
                </div>

                <div className="col-12 col-md-6">
                  <label className="form-label text-muted small fw-bold">Branch Location Name *</label>
                  <input
                    type="text"
                    className="input-athletic"
                    placeholder="e.g. Bandra West Athletic Hub"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>

                <div className="col-12 col-md-6">
                  <label className="form-label text-muted small fw-bold">City *</label>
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
                  <label className="form-label text-muted small fw-bold">Contact Phone</label>
                  <input
                    type="text"
                    className="input-athletic"
                    placeholder="+91 98765 43210"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>

                <div className="col-12 col-md-6">
                  <label className="form-label text-muted small fw-bold">Branch Email</label>
                  <input
                    type="email"
                    className="input-athletic"
                    placeholder="branch@rofitness.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>

                <div className="col-12 col-md-6">
                  <label className="form-label text-muted small fw-bold">Opening Time</label>
                  <input
                    type="text"
                    className="input-athletic"
                    value={formData.openingTime}
                    onChange={(e) => setFormData({ ...formData, openingTime: e.target.value })}
                  />
                </div>

                <div className="col-12 col-md-6">
                  <label className="form-label text-muted small fw-bold">Closing Time</label>
                  <input
                    type="text"
                    className="input-athletic"
                    value={formData.closingTime}
                    onChange={(e) => setFormData({ ...formData, closingTime: e.target.value })}
                  />
                </div>

                <div className="col-12">
                  <label className="form-label text-muted small fw-bold">Full Street Address</label>
                  <input
                    type="text"
                    className="input-athletic"
                    placeholder="e.g. 4th Floor, Platinum Sports Complex, Linking Road"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  />
                </div>

                <div className="col-12 col-md-6">
                  <label className="form-label text-muted small fw-bold">State / Region</label>
                  <input
                    type="text"
                    className="input-athletic"
                    placeholder="e.g. Maharashtra"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                  />
                </div>

                <div className="col-12 col-md-6">
                  <label className="form-label text-muted small fw-bold">Initial Status</label>
                  <select
                    className="input-athletic"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                  </select>
                </div>
              </div>

              <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top border-dark">
                <button type="button" className="btn btn-secondary-sm" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary-sm">
                  {selectedBranch ? 'Update Facility' : 'Save & Integrate Branch'}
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
