import React, { useEffect, useState, useCallback } from 'react';
import adminApi from '../../services/adminApi';
import {
  ScrollText,
  Search,
  Filter,
  RefreshCw,
  Trash2,
  Download,
  Eye,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Info,
  ShieldAlert,
  Activity,
  Calendar,
  X,
  User,
  Clock,
  Layers,
  ArrowUpRight,
} from 'lucide-react';
import Swal from 'sweetalert2';

const CATEGORIES = [
  'ALL',
  'BRANCH',
  'GYM',
  'USER',
  'PLAN',
  'SETTINGS',
  'CMS',
  'AUTH',
  'SECURITY',
  'SYSTEM',
];

const STATUSES = ['ALL', 'SUCCESS', 'WARNING', 'FAILED', 'INFO'];

const AdminAuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ totalEvents: 0, totalToday: 0, securityAlerts: 0 });
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [selectedLog, setSelectedLog] = useState(null);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const response = await adminApi.get('/api/admin/audit-logs', {
        params: {
          search,
          category,
          status,
          page: pagination.page,
          limit: pagination.limit,
        },
      });

      if (response.data?.success) {
        setLogs(response.data.data);
        if (response.data.pagination) {
          setPagination(response.data.pagination);
        }
        if (response.data.stats) {
          setStats(response.data.stats);
        }
      }
    } catch (error) {
      console.error('Failed to fetch audit logs:', error);
    } finally {
      setLoading(false);
    }
  }, [search, category, status, pagination.page, pagination.limit]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handlePurge = () => {
    Swal.fire({
      title: 'Purge Audit Logs?',
      text: 'This will permanently archive and clear historical audit trail logs.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ff2a2a',
      cancelButtonColor: '#1e2433',
      confirmButtonText: 'Yes, Purge Logs',
      cancelButtonText: 'Cancel',
      background: '#10141d',
      color: '#ffffff',
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await adminApi.delete('/api/admin/audit-logs/purge');
          Swal.fire({
            title: 'Purged',
            text: 'Audit logs cleared successfully.',
            icon: 'success',
            timer: 1500,
            showConfirmButton: false,
            background: '#10141d',
            color: '#fff',
          });
          fetchLogs();
        } catch (err) {
          Swal.fire({
            title: 'Error',
            text: 'Failed to purge audit logs.',
            icon: 'error',
            background: '#10141d',
            color: '#fff',
          });
        }
      }
    });
  };

  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(logs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `audit_logs_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const getStatusBadge = (s) => {
    switch (s) {
      case 'SUCCESS':
        return (
          <span className="badge bg-success bg-opacity-25 text-success border border-success border-opacity-25 d-inline-flex align-items-center gap-1">
            <CheckCircle2 size={12} /> SUCCESS
          </span>
        );
      case 'WARNING':
        return (
          <span className="badge bg-warning bg-opacity-25 text-warning border border-warning border-opacity-25 d-inline-flex align-items-center gap-1">
            <AlertTriangle size={12} /> WARNING
          </span>
        );
      case 'FAILED':
        return (
          <span className="badge bg-danger bg-opacity-25 text-danger border border-danger border-opacity-25 d-inline-flex align-items-center gap-1">
            <XCircle size={12} /> FAILED
          </span>
        );
      default:
        return (
          <span className="badge bg-info bg-opacity-25 text-info border border-info border-opacity-25 d-inline-flex align-items-center gap-1">
            <Info size={12} /> {s || 'INFO'}
          </span>
        );
    }
  };

  const getCategoryColor = (cat) => {
    switch (cat) {
      case 'BRANCH':
        return '#06b6d4';
      case 'GYM':
        return '#8b5cf6';
      case 'USER':
        return '#3b82f6';
      case 'PLAN':
        return '#ff2a2a';
      case 'SECURITY':
      case 'AUTH':
        return '#ef4444';
      default:
        return '#e2e8f0';
    }
  };

  return (
    <div className="container-fluid p-0">
      {/* Header */}
      <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between mb-4 gap-3">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1">
            <span className="badge badge-red text-uppercase" style={{ letterSpacing: '0.08em' }}>
              SECURITY & COMPLIANCE
            </span>
            <span className="text-secondary small">• Master Audit Trail</span>
          </div>
          <h2 className="fw-bold m-0 font-hero" style={{ fontSize: '2.4rem' }}>
            BACKOFFICE <span className="text-red">AUDIT LOGS</span>
          </h2>
          <p className="text-muted m-0" style={{ fontSize: '0.9rem' }}>
            Real-time administrative operations, entity lifecycle events, and security access telemetry
          </p>
        </div>

        <div className="d-flex align-items-center gap-2 flex-wrap">
          <button
            onClick={fetchLogs}
            className="btn btn-outline-secondary text-white btn-sm d-flex align-items-center gap-1 border-dark"
            title="Refresh logs"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Sync</span>
          </button>
          <button
            onClick={handleExportJSON}
            className="btn btn-secondary-sm d-flex align-items-center gap-1"
            title="Export logs as JSON"
          >
            <Download size={14} />
            <span>Export</span>
          </button>
          <button
            onClick={handlePurge}
            className="btn btn-outline-danger btn-sm d-flex align-items-center gap-1"
            title="Purge audit logs"
          >
            <Trash2 size={14} />
            <span>Purge</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Bar */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-lg-3">
          <div className="content-card p-3 d-flex align-items-center justify-content-between">
            <div>
              <p className="text-secondary small m-0 text-uppercase fw-bold" style={{ fontSize: '0.72rem' }}>Total Audit Events</p>
              <h3 className="text-white fw-bold m-0 mt-1">{stats.totalEvents}</h3>
            </div>
            <div className="p-2 rounded bg-danger bg-opacity-10 text-danger">
              <ScrollText size={24} />
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3">
          <div className="content-card p-3 d-flex align-items-center justify-content-between">
            <div>
              <p className="text-secondary small m-0 text-uppercase fw-bold" style={{ fontSize: '0.72rem' }}>Events Logged Today</p>
              <h3 className="text-white fw-bold m-0 mt-1">{stats.totalToday}</h3>
            </div>
            <div className="p-2 rounded bg-info bg-opacity-10 text-info">
              <Activity size={24} />
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3">
          <div className="content-card p-3 d-flex align-items-center justify-content-between">
            <div>
              <p className="text-secondary small m-0 text-uppercase fw-bold" style={{ fontSize: '0.72rem' }}>Security Warnings</p>
              <h3 className="text-white fw-bold m-0 mt-1">{stats.securityAlerts}</h3>
            </div>
            <div className="p-2 rounded bg-warning bg-opacity-10 text-warning">
              <ShieldAlert size={24} />
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3">
          <div className="content-card p-3 d-flex align-items-center justify-content-between">
            <div>
              <p className="text-secondary small m-0 text-uppercase fw-bold" style={{ fontSize: '0.72rem' }}>Cluster Status</p>
              <h3 className="text-success fw-bold m-0 mt-1" style={{ fontSize: '1.2rem' }}>PROTECTED</h3>
            </div>
            <div className="p-2 rounded bg-success bg-opacity-10 text-success">
              <CheckCircle2 size={24} />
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
                placeholder="Search action, administrator, target entity..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="col-12 col-sm-6 col-md-4">
            <select
              className="input-athletic"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'ALL' ? 'All Event Categories' : `Category: ${cat}`}
                </option>
              ))}
            </select>
          </div>

          <div className="col-12 col-sm-6 col-md-3">
            <select
              className="input-athletic"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st === 'ALL' ? 'All Status Levels' : `Status: ${st}`}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="content-card">
        {loading ? (
          <div className="d-flex justify-content-center p-5">
            <div className="spinner-border text-danger" role="status"></div>
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-5 text-muted">
            <ScrollText size={48} className="mb-3 opacity-50" />
            <h5>No Audit Records Found</h5>
            <p className="small">Try adjusting search parameters or filter criteria.</p>
          </div>
        ) : (
          <>
            <div className="table-responsive">
              <table className="custom-table align-middle">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Action</th>
                    <th>Category</th>
                    <th>Operator</th>
                    <th>Target Entity</th>
                    <th>Status</th>
                    <th className="text-end">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => {
                    const dateObj = new Date(log.createdAt || Date.now());
                    const timeStr = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                    const dateStr = dateObj.toLocaleDateString();

                    return (
                      <tr key={log._id}>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          <div className="text-white fw-bold" style={{ fontSize: '0.86rem' }}>{timeStr}</div>
                          <small className="text-muted" style={{ fontSize: '0.74rem' }}>{dateStr}</small>
                        </td>

                        <td>
                          <span
                            className="badge text-white fw-bold"
                            style={{
                              backgroundColor: 'rgba(255, 255, 255, 0.08)',
                              border: '1px solid rgba(255, 255, 255, 0.12)',
                              fontSize: '0.78rem',
                              letterSpacing: '0.04em',
                            }}
                          >
                            {log.action}
                          </span>
                        </td>

                        <td>
                          <span
                            className="badge"
                            style={{
                              color: getCategoryColor(log.category),
                              backgroundColor: 'rgba(255, 255, 255, 0.04)',
                              border: `1px solid ${getCategoryColor(log.category)}40`,
                              fontSize: '0.72rem',
                            }}
                          >
                            {log.category}
                          </span>
                        </td>

                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <div
                              className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold"
                              style={{ width: '24px', height: '24px', backgroundColor: '#ff2a2a', fontSize: '0.65rem' }}
                            >
                              {log.adminName ? log.adminName[0].toUpperCase() : 'A'}
                            </div>
                            <div>
                              <div className="text-white" style={{ fontSize: '0.84rem' }}>{log.adminName || 'Admin'}</div>
                              <small className="text-muted" style={{ fontSize: '0.72rem' }}>{log.adminEmail}</small>
                            </div>
                          </div>
                        </td>

                        <td>
                          <div className="text-silver fw-semibold" style={{ fontSize: '0.84rem' }}>
                            {log.targetEntity || 'System'}
                          </div>
                          {log.targetId && (
                            <small className="text-muted" style={{ fontSize: '0.7rem' }}>
                              ID: {log.targetId.slice(-8)}
                            </small>
                          )}
                        </td>

                        <td>{getStatusBadge(log.status)}</td>

                        <td className="text-end">
                          <button
                            onClick={() => setSelectedLog(log)}
                            className="btn btn-sm btn-outline-secondary text-white p-1 px-2 border-dark"
                            title="Inspect Payload"
                          >
                            <Eye size={14} className="me-1" />
                            <span style={{ fontSize: '0.78rem' }}>Inspect</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {pagination.totalPages > 1 && (
              <div className="d-flex justify-content-between align-items-center mt-3 pt-3 border-top border-dark">
                <div className="text-muted small">
                  Showing {logs.length} of {pagination.total} audit entries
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

      {/* Details Inspection Modal */}
      {selectedLog && (
        <div className="custom-modal-backdrop" onClick={() => setSelectedLog(null)}>
          <div
            className="custom-modal-card"
            style={{ maxWidth: '640px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom border-dark">
              <div className="d-flex align-items-center gap-2">
                <ScrollText size={20} className="text-red" />
                <h4 className="m-0 font-display">Audit Event Inspector</h4>
              </div>
              <button className="btn text-muted p-1" onClick={() => setSelectedLog(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="row g-2 mb-3">
              <div className="col-6">
                <small className="text-muted d-block">Action Event</small>
                <span className="text-white fw-bold">{selectedLog.action}</span>
              </div>
              <div className="col-6">
                <small className="text-muted d-block">Category</small>
                <span className="text-info fw-bold">{selectedLog.category}</span>
              </div>
              <div className="col-6">
                <small className="text-muted d-block">Operator</small>
                <span className="text-white">{selectedLog.adminName} ({selectedLog.adminEmail})</span>
              </div>
              <div className="col-6">
                <small className="text-muted d-block">Timestamp</small>
                <span className="text-white">{new Date(selectedLog.createdAt).toLocaleString()}</span>
              </div>
              <div className="col-6">
                <small className="text-muted d-block">Target Entity</small>
                <span className="text-white">{selectedLog.targetEntity || 'None'}</span>
              </div>
              <div className="col-6">
                <small className="text-muted d-block">IP Address</small>
                <span className="text-muted font-monospace">{selectedLog.ipAddress || '127.0.0.1'}</span>
              </div>
            </div>

            <div className="mb-3">
              <small className="text-muted d-block mb-1">Payload & Context Data</small>
              <pre
                className="p-3 rounded text-success font-monospace"
                style={{
                  backgroundColor: '#07090e',
                  border: '1px solid rgba(255,255,255,0.08)',
                  fontSize: '0.82rem',
                  maxHeight: '220px',
                  overflowY: 'auto',
                }}
              >
                {JSON.stringify(selectedLog.details || {}, null, 2)}
              </pre>
            </div>

            <div className="d-flex justify-content-end">
              <button
                type="button"
                className="btn btn-secondary-sm"
                onClick={() => setSelectedLog(null)}
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminAuditLogs;
