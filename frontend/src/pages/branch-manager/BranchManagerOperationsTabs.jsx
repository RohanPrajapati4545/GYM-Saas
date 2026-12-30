import React, { useState } from 'react';
import gymOwnerApi from '../../services/gymOwnerApi';
import Swal from 'sweetalert2';
import {
  PhoneCall,
  CreditCard,
  Receipt,
  Package,
  Dumbbell,
  BarChart3,
  Bell,
  Settings,
  Plus,
  Search,
  Trash2,
  Edit2,
  UserPlus,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  Wrench,
  ShoppingCart,
  RefreshCw,
  Download,
  TrendingUp,
  Save,
  X,
} from 'lucide-react';

export const BranchManagerOperationsTabs = ({
  activeTab,
  branch,
  members,
  trainers,
  staff,
  leads,
  payments,
  expenses,
  products,
  equipment,
  notifications,
  dashboardData,
  reloadAll,
}) => {
  const [search, setSearch] = useState('');
  const [subFilter, setSubFilter] = useState('ALL');

  // --- LEADS STATE ---
  const [showLeadModal, setShowLeadModal] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [leadForm, setLeadForm] = useState({
    name: '',
    phone: '',
    email: '',
    interestedPlan: 'MONTHLY',
    followUpDate: '',
    assignedStaff: 'Branch Manager',
    notes: '',
    status: 'NEW',
  });

  // --- PAYMENT STATE ---
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentForm, setPaymentForm] = useState({
    memberName: '',
    planName: 'MONTHLY',
    amount: 1500,
    paymentMethod: 'UPI',
    status: 'COMPLETED',
    notes: '',
  });

  // --- EXPENSE STATE ---
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expenseForm, setExpenseForm] = useState({
    title: '',
    category: 'ELECTRICITY',
    amount: '',
    expenseDate: new Date().toISOString().slice(0, 10),
    notes: '',
  });

  // --- PRODUCT STATE ---
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState({
    name: '',
    category: 'SUPPLEMENTS',
    price: '',
    stock: '',
    minStockAlert: 5,
    sku: '',
  });

  // --- EQUIPMENT STATE ---
  const [showEquipmentModal, setShowEquipmentModal] = useState(false);
  const [editingEquipment, setEditingEquipment] = useState(null);
  const [equipmentForm, setEquipmentForm] = useState({
    name: '',
    category: 'Cardio / Strength',
    brand: '',
    status: 'WORKING',
  });

  // --- REPORTS FILTER ---
  const [reportMonth, setReportMonth] = useState(new Date().getMonth());
  const [reportYear, setReportYear] = useState(new Date().getFullYear());

  // --- BRANCH SETTINGS STATE ---
  const [settingsForm, setSettingsForm] = useState({
    phone: branch?.phone || '',
    email: branch?.email || '',
    address: branch?.address || '',
    openingTime: branch?.openingTime || '06:00 AM',
    closingTime: branch?.closingTime || '10:00 PM',
    workingDays: branch?.workingDays || 'Monday - Saturday',
    gymRules: branch?.gymRules || 'Carry a clean towel, wear proper gym shoes, and re-rack weights.',
  });

  // =====================================
  // HANDLERS
  // =====================================
  const handleSaveLead = async (e) => {
    e.preventDefault();
    try {
      if (editingLead) {
        await gymOwnerApi.put(`/api/owner/branch-ops/leads/${editingLead._id}`, leadForm);
      } else {
        await gymOwnerApi.post('/api/owner/branch-ops/leads', leadForm);
      }
      Swal.fire({ title: 'Saved', text: 'Enquiry saved successfully', icon: 'success', timer: 1300, showConfirmButton: false, background: '#10141d', color: '#fff' });
      setShowLeadModal(false);
      reloadAll();
    } catch (err) {
      Swal.fire({ title: 'Error', text: err.response?.data?.message || 'Failed to save enquiry', icon: 'error', background: '#10141d', color: '#fff' });
    }
  };

  const handleConvertLead = async (lead) => {
    const res = await Swal.fire({
      title: `Convert ${lead.name} to Member?`,
      text: `This will register ${lead.name} as an active member on the ${lead.interestedPlan} plan.`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#ff2a2a',
      confirmButtonText: 'Yes, Convert',
      background: '#10141d',
      color: '#fff',
    });
    if (res.isConfirmed) {
      try {
        await gymOwnerApi.post(`/api/owner/branch-ops/leads/${lead._id}/convert`, { planType: lead.interestedPlan });
        Swal.fire({ title: 'Converted!', text: `${lead.name} is now an active member.`, icon: 'success', timer: 1500, showConfirmButton: false, background: '#10141d', color: '#fff' });
        reloadAll();
      } catch (err) {
        Swal.fire({ title: 'Error', text: 'Conversion failed', icon: 'error', background: '#10141d', color: '#fff' });
      }
    }
  };

  const handleDeleteLead = async (id) => {
    await gymOwnerApi.delete(`/api/owner/branch-ops/leads/${id}`);
    reloadAll();
  };

  const handleSavePayment = async (e) => {
    e.preventDefault();
    try {
      await gymOwnerApi.post('/api/owner/branch-ops/payments', paymentForm);
      Swal.fire({ title: 'Recorded', text: 'Payment transaction saved', icon: 'success', timer: 1300, showConfirmButton: false, background: '#10141d', color: '#fff' });
      setShowPaymentModal(false);
      reloadAll();
    } catch (err) {
      Swal.fire({ title: 'Error', text: 'Failed to save payment', icon: 'error', background: '#10141d', color: '#fff' });
    }
  };

  const handlePaymentStatus = async (id, status) => {
    await gymOwnerApi.patch(`/api/owner/branch-ops/payments/${id}/status`, { status });
    reloadAll();
  };

  const handleSaveExpense = async (e) => {
    e.preventDefault();
    try {
      await gymOwnerApi.post('/api/owner/branch-ops/expenses', {
        ...expenseForm,
        amount: Number(expenseForm.amount),
      });
      Swal.fire({ title: 'Added', text: 'Branch expense logged', icon: 'success', timer: 1300, showConfirmButton: false, background: '#10141d', color: '#fff' });
      setShowExpenseModal(false);
      reloadAll();
    } catch (err) {
      Swal.fire({ title: 'Error', text: 'Failed to log expense', icon: 'error', background: '#10141d', color: '#fff' });
    }
  };

  const handleDeleteExpense = async (id) => {
    await gymOwnerApi.delete(`/api/owner/branch-ops/expenses/${id}`);
    reloadAll();
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...productForm,
        price: Number(productForm.price),
        stock: Number(productForm.stock),
        minStockAlert: Number(productForm.minStockAlert) || 5,
      };
      if (editingProduct) {
        await gymOwnerApi.put(`/api/owner/branch-ops/products/${editingProduct._id}`, payload);
      } else {
        await gymOwnerApi.post('/api/owner/branch-ops/products', payload);
      }
      Swal.fire({ title: 'Saved', text: 'Product inventory updated', icon: 'success', timer: 1300, showConfirmButton: false, background: '#10141d', color: '#fff' });
      setShowProductModal(false);
      reloadAll();
    } catch (err) {
      Swal.fire({ title: 'Error', text: 'Failed to save product', icon: 'error', background: '#10141d', color: '#fff' });
    }
  };

  const handleProductSale = async (product) => {
    const { value: formValues } = await Swal.fire({
      title: `Sell ${product.name}`,
      html: `
        <input id="swal-qty" type="number" min="1" max="${product.stock}" value="1" class="swal2-input" placeholder="Quantity">
        <input id="swal-buyer" type="text" class="swal2-input" placeholder="Member / Buyer Name">
      `,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonColor: '#ff2a2a',
      background: '#10141d',
      color: '#fff',
      preConfirm: () => ({
        quantity: Number(document.getElementById('swal-qty').value) || 1,
        buyerName: document.getElementById('swal-buyer').value || 'Walk-in Member',
      }),
    });
    if (formValues) {
      try {
        await gymOwnerApi.post(`/api/owner/branch-ops/products/${product._id}/sale`, formValues);
        Swal.fire({ title: 'Sold!', text: 'Sale recorded & stock updated', icon: 'success', timer: 1300, showConfirmButton: false, background: '#10141d', color: '#fff' });
        reloadAll();
      } catch (err) {
        Swal.fire({ title: 'Error', text: err.response?.data?.message || 'Sale failed', icon: 'error', background: '#10141d', color: '#fff' });
      }
    }
  };

  const handleRestockProduct = async (product) => {
    const { value: qty } = await Swal.fire({
      title: `Restock ${product.name}`,
      input: 'number',
      inputLabel: 'Quantity to add',
      inputValue: 10,
      showCancelButton: true,
      confirmButtonColor: '#ff2a2a',
      background: '#10141d',
      color: '#fff',
    });
    if (qty && Number(qty) > 0) {
      await gymOwnerApi.post(`/api/owner/branch-ops/products/${product._id}/restock`, { quantity: Number(qty) });
      reloadAll();
    }
  };

  const handleSaveEquipment = async (e) => {
    e.preventDefault();
    try {
      if (editingEquipment) {
        await gymOwnerApi.put(`/api/owner/branch-ops/equipment/${editingEquipment._id}`, equipmentForm);
      } else {
        await gymOwnerApi.post('/api/owner/branch-ops/equipment', equipmentForm);
      }
      Swal.fire({ title: 'Saved', text: 'Equipment saved', icon: 'success', timer: 1300, showConfirmButton: false, background: '#10141d', color: '#fff' });
      setShowEquipmentModal(false);
      reloadAll();
    } catch (err) {
      Swal.fire({ title: 'Error', text: 'Failed to save equipment', icon: 'error', background: '#10141d', color: '#fff' });
    }
  };

  const handleLogMaintenance = async (item) => {
    const { value: issue } = await Swal.fire({
      title: `Log Maintenance: ${item.name}`,
      input: 'text',
      inputPlaceholder: 'Describe issue or repair work...',
      showCancelButton: true,
      confirmButtonColor: '#ff2a2a',
      background: '#10141d',
      color: '#fff',
    });
    if (issue) {
      await gymOwnerApi.post(`/api/owner/branch-ops/equipment/${item._id}/maintenance`, {
        issue,
        status: 'MAINTENANCE',
      });
      reloadAll();
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await gymOwnerApi.put('/api/owner/branch-ops/settings', settingsForm);
      Swal.fire({ title: 'Saved!', text: 'Branch settings updated successfully', icon: 'success', timer: 1400, showConfirmButton: false, background: '#10141d', color: '#fff' });
      reloadAll();
    } catch (err) {
      Swal.fire({ title: 'Error', text: 'Failed to update branch settings', icon: 'error', background: '#10141d', color: '#fff' });
    }
  };

  // =====================================
  // TAB 7: LEADS / CRM
  // =====================================
  if (activeTab === 'Leads') {
    const leadStatuses = ['ALL', 'NEW', 'CONTACTED', 'INTERESTED', 'CONVERTED', 'LOST'];
    const filteredLeads = leads.filter((l) => {
      const matchStatus = subFilter === 'ALL' || !leadStatuses.includes(subFilter) || l.status === subFilter;
      const matchSearch =
        !search ||
        l.name?.toLowerCase().includes(search.toLowerCase()) ||
        l.phone?.includes(search) ||
        l.email?.toLowerCase().includes(search.toLowerCase());
      return matchStatus && matchSearch;
    });

    return (
      <div className="content-card">
        <div className="card-header-clean flex-wrap gap-3">
          <div>
            <h3 className="card-title">Leads & Enquiry CRM ({filteredLeads.length})</h3>
            <p className="text-muted small m-0">Track walk-ins, follow-ups, and convert prospects to active members</p>
          </div>
          <button
            className="btn-red"
            onClick={() => {
              setEditingLead(null);
              setLeadForm({ name: '', phone: '', email: '', interestedPlan: 'MONTHLY', followUpDate: '', assignedStaff: 'Branch Manager', notes: '', status: 'NEW' });
              setShowLeadModal(true);
            }}
          >
            <Plus size={16} /> Add Enquiry
          </button>
        </div>

        <div className="d-flex flex-wrap gap-2 mb-3">
          {leadStatuses.map((st) => (
            <button
              key={st}
              className={`btn btn-sm ${subFilter === st ? 'btn-danger' : 'btn-outline-secondary text-white border-dark'}`}
              onClick={() => setSubFilter(st)}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="search-box mb-3" style={{ maxWidth: '380px' }}>
          <Search size={15} className="search-icon" />
          <input type="text" className="search-input w-100" placeholder="Search enquiry by name, phone..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>

        {filteredLeads.length > 0 ? (
          <div className="table-responsive">
            <table className="custom-table align-middle">
              <thead>
                <tr>
                  <th>Prospect</th>
                  <th>Contact</th>
                  <th>Interested Plan</th>
                  <th>Follow-up</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredLeads.map((l) => (
                  <tr key={l._id}>
                    <td>
                      <strong className="text-white d-block">{l.name}</strong>
                      <small className="text-muted">Assigned: {l.assignedStaff || 'Manager'}</small>
                    </td>
                    <td>
                      <div className="text-silver">{l.phone}</div>
                      <small className="text-muted">{l.email || '—'}</small>
                    </td>
                    <td><span className="badge badge-owner">{l.interestedPlan}</span></td>
                    <td className="text-muted small">
                      {l.followUpDate ? new Date(l.followUpDate).toLocaleDateString() : 'Not scheduled'}
                    </td>
                    <td>
                      <span className={`badge ${l.status === 'CONVERTED' ? 'badge-success' : l.status === 'LOST' ? 'badge-danger' : 'bg-warning text-dark'}`}>
                        {l.status}
                      </span>
                    </td>
                    <td className="text-end">
                      {l.status !== 'CONVERTED' && (
                        <button className="btn btn-sm btn-success me-1" onClick={() => handleConvertLead(l)} title="Convert to Member">
                          <UserPlus size={13} /> Convert
                        </button>
                      )}
                      <button
                        className="btn btn-sm btn-outline-secondary border-dark text-white me-1"
                        onClick={() => {
                          setEditingLead(l);
                          setLeadForm({ ...l, followUpDate: l.followUpDate ? l.followUpDate.slice(0, 10) : '' });
                          setShowLeadModal(true);
                        }}
                      >
                        <Edit2 size={13} />
                      </button>
                      <button className="btn btn-sm btn-outline-danger border-0" onClick={() => handleDeleteLead(l._id)}>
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
            <PhoneCall size={42} className="mb-2 text-red" />
            <p>No enquiries found. Add your first prospect lead!</p>
          </div>
        )}

        {showLeadModal && (
          <div className="custom-modal-backdrop" onClick={() => setShowLeadModal(false)}>
            <div className="custom-modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h4 className="m-0 text-white">{editingLead ? 'Edit Enquiry' : 'New Gym Enquiry'}</h4>
                <button className="btn text-white p-1" onClick={() => setShowLeadModal(false)}><X size={18} /></button>
              </div>
              <form onSubmit={handleSaveLead} className="row g-3">
                <div className="col-md-6">
                  <label className="label-athletic">Full Name *</label>
                  <input type="text" className="input-athletic" style={{ paddingLeft: 12 }} value={leadForm.name} onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })} required />
                </div>
                <div className="col-md-6">
                  <label className="label-athletic">Phone *</label>
                  <input type="text" className="input-athletic" style={{ paddingLeft: 12 }} value={leadForm.phone} onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })} required />
                </div>
                <div className="col-md-6">
                  <label className="label-athletic">Email</label>
                  <input type="email" className="input-athletic" style={{ paddingLeft: 12 }} value={leadForm.email} onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })} />
                </div>
                <div className="col-md-6">
                  <label className="label-athletic">Interested Plan</label>
                  <select className="input-athletic" style={{ paddingLeft: 12 }} value={leadForm.interestedPlan} onChange={(e) => setLeadForm({ ...leadForm, interestedPlan: e.target.value })}>
                    <option value="MONTHLY">Monthly</option>
                    <option value="QUARTERLY">Quarterly</option>
                    <option value="HALF_YEARLY">Half Yearly</option>
                    <option value="ANNUAL">Annual</option>
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="label-athletic">Follow-up Date</label>
                  <input type="date" className="input-athletic" style={{ paddingLeft: 12 }} value={leadForm.followUpDate} onChange={(e) => setLeadForm({ ...leadForm, followUpDate: e.target.value })} />
                </div>
                <div className="col-md-6">
                  <label className="label-athletic">Lead Status</label>
                  <select className="input-athletic" style={{ paddingLeft: 12 }} value={leadForm.status} onChange={(e) => setLeadForm({ ...leadForm, status: e.target.value })}>
                    <option value="NEW">New</option>
                    <option value="CONTACTED">Contacted</option>
                    <option value="INTERESTED">Interested</option>
                    <option value="CONVERTED">Converted</option>
                    <option value="LOST">Lost</option>
                  </select>
                </div>
                <div className="col-12">
                  <label className="label-athletic">Notes</label>
                  <input type="text" className="input-athletic" style={{ paddingLeft: 12 }} value={leadForm.notes} onChange={(e) => setLeadForm({ ...leadForm, notes: e.target.value })} placeholder="Fitness goals, timing preference..." />
                </div>
                <div className="col-12 d-flex justify-content-end gap-2 mt-3">
                  <button type="button" className="btn btn-secondary-sm" onClick={() => setShowLeadModal(false)}>Cancel</button>
                  <button type="submit" className="btn-red">Save Enquiry</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =====================================
  // TAB 8: PAYMENTS & TRANSACTIONS
  // =====================================
  if (activeTab === 'Payments') {
    const payStatuses = ['ALL', 'COMPLETED', 'PENDING', 'FAILED', 'REFUNDED'];
    const filteredPayments = payments.filter((p) => {
      const matchStatus = subFilter === 'ALL' || !payStatuses.includes(subFilter) || p.status === subFilter;
      const matchSearch = !search || p.memberName?.toLowerCase().includes(search.toLowerCase()) || p.transactionId?.toLowerCase().includes(search.toLowerCase());
      return matchStatus && matchSearch;
    });

    return (
      <div className="content-card">
        <div className="card-header-clean flex-wrap gap-3">
          <div>
            <h3 className="card-title">Payments & Transactions ({filteredPayments.length})</h3>
            <p className="text-muted small m-0">Record manual payments, track pending dues, and manage refunds</p>
          </div>
          <button className="btn-red" onClick={() => setShowPaymentModal(true)}>
            <Plus size={16} /> Record Payment
          </button>
        </div>

        <div className="d-flex flex-wrap gap-2 mb-3">
          {payStatuses.map((st) => (
            <button key={st} className={`btn btn-sm ${subFilter === st ? 'btn-danger' : 'btn-outline-secondary text-white border-dark'}`} onClick={() => setSubFilter(st)}>
              {st}
            </button>
          ))}
        </div>

        <div className="table-responsive">
          <table className="custom-table align-middle">
            <thead>
              <tr>
                <th>Transaction ID</th>
                <th>Member</th>
                <th>Plan / Item</th>
                <th>Method</th>
                <th>Amount</th>
                <th>Date</th>
                <th>Status</th>
                <th className="text-end">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredPayments.map((p) => (
                <tr key={p._id}>
                  <td className="font-monospace text-muted small">{p.transactionId}</td>
                  <td className="text-white fw-bold">{p.memberName}</td>
                  <td className="text-silver">{p.planName}</td>
                  <td><span className="badge badge-owner">{p.paymentMethod}</span></td>
                  <td className="text-success fw-bold">₹{p.amount}</td>
                  <td className="text-muted small">{new Date(p.paymentDate || p.createdAt).toLocaleDateString()}</td>
                  <td>
                    <span className={`badge ${p.status === 'COMPLETED' ? 'badge-success' : p.status === 'PENDING' ? 'bg-warning text-dark' : 'badge-danger'}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="text-end">
                    {p.status === 'PENDING' && (
                      <button className="btn btn-sm btn-success me-1" onClick={() => handlePaymentStatus(p._id, 'COMPLETED')}>Mark Paid</button>
                    )}
                    {p.status === 'COMPLETED' && (
                      <button className="btn btn-sm btn-outline-warning" onClick={() => handlePaymentStatus(p._id, 'REFUNDED')}>Refund</button>
                    )}
                  </td>
                </tr>
              ))}
              {filteredPayments.length === 0 && (
                <tr><td colSpan="8" className="text-center py-4 text-muted">No transactions found.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {showPaymentModal && (
          <div className="custom-modal-backdrop" onClick={() => setShowPaymentModal(false)}>
            <div className="custom-modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h4 className="m-0 text-white">Record Manual Payment</h4>
                <button className="btn text-white p-1" onClick={() => setShowPaymentModal(false)}><X size={18} /></button>
              </div>
              <form onSubmit={handleSavePayment} className="row g-3">
                <div className="col-12">
                  <label className="label-athletic">Member Name *</label>
                  <input type="text" className="input-athletic" style={{ paddingLeft: 12 }} value={paymentForm.memberName} onChange={(e) => setPaymentForm({ ...paymentForm, memberName: e.target.value })} required />
                </div>
                <div className="col-md-6">
                  <label className="label-athletic">Plan / Purpose</label>
                  <input type="text" className="input-athletic" style={{ paddingLeft: 12 }} value={paymentForm.planName} onChange={(e) => setPaymentForm({ ...paymentForm, planName: e.target.value })} />
                </div>
                <div className="col-md-6">
                  <label className="label-athletic">Amount (₹) *</label>
                  <input type="number" className="input-athletic" style={{ paddingLeft: 12 }} value={paymentForm.amount} onChange={(e) => setPaymentForm({ ...paymentForm, amount: Number(e.target.value) })} required />
                </div>
                <div className="col-md-6">
                  <label className="label-athletic">Payment Method</label>
                  <select className="input-athletic" style={{ paddingLeft: 12 }} value={paymentForm.paymentMethod} onChange={(e) => setPaymentForm({ ...paymentForm, paymentMethod: e.target.value })}>
                    <option value="UPI">UPI</option>
                    <option value="CASH">Cash</option>
                    <option value="CARD">Card</option>
                    <option value="ONLINE">Online Payment</option>
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="label-athletic">Status</label>
                  <select className="input-athletic" style={{ paddingLeft: 12 }} value={paymentForm.status} onChange={(e) => setPaymentForm({ ...paymentForm, status: e.target.value })}>
                    <option value="COMPLETED">Completed</option>
                    <option value="PENDING">Pending</option>
                    <option value="FAILED">Failed</option>
                  </select>
                </div>
                <div className="col-12 d-flex justify-content-end gap-2 mt-3">
                  <button type="button" className="btn btn-secondary-sm" onClick={() => setShowPaymentModal(false)}>Cancel</button>
                  <button type="submit" className="btn-red">Save Payment</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =====================================
  // TAB 9: EXPENSES MANAGEMENT
  // =====================================
  if (activeTab === 'Expenses') {
    const totalExp = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    return (
      <div className="content-card">
        <div className="card-header-clean flex-wrap gap-3">
          <div>
            <h3 className="card-title">Branch Expenses (Total: ₹{totalExp.toLocaleString()})</h3>
            <p className="text-muted small m-0">Electricity bills, equipment repairs, cleaning, maintenance, and staff costs</p>
          </div>
          <button className="btn-red" onClick={() => setShowExpenseModal(true)}>
            <Plus size={16} /> Add Expense
          </button>
        </div>

        <div className="table-responsive">
          <table className="custom-table align-middle">
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>Amount</th>
                <th>Date</th>
                <th>Notes</th>
                <th className="text-end">Action</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((ex) => (
                <tr key={ex._id}>
                  <td className="text-white fw-bold">{ex.title}</td>
                  <td><span className="badge badge-owner">{ex.category}</span></td>
                  <td className="text-danger fw-bold">₹{ex.amount}</td>
                  <td className="text-muted small">{new Date(ex.expenseDate || ex.createdAt).toLocaleDateString()}</td>
                  <td className="text-muted small">{ex.notes || '—'}</td>
                  <td className="text-end">
                    <button className="btn btn-sm btn-outline-danger border-0" onClick={() => handleDeleteExpense(ex._id)}><Trash2 size={14} /></button>
                  </td>
                </tr>
              ))}
              {expenses.length === 0 && (
                <tr><td colSpan="6" className="text-center py-4 text-muted">No expenses logged yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {showExpenseModal && (
          <div className="custom-modal-backdrop" onClick={() => setShowExpenseModal(false)}>
            <div className="custom-modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h4 className="m-0 text-white">Add Branch Expense</h4>
                <button className="btn text-white p-1" onClick={() => setShowExpenseModal(false)}><X size={18} /></button>
              </div>
              <form onSubmit={handleSaveExpense} className="row g-3">
                <div className="col-12">
                  <label className="label-athletic">Expense Title *</label>
                  <input type="text" className="input-athletic" style={{ paddingLeft: 12 }} value={expenseForm.title} onChange={(e) => setExpenseForm({ ...expenseForm, title: e.target.value })} placeholder="e.g. Monthly Electricity Bill" required />
                </div>
                <div className="col-md-6">
                  <label className="label-athletic">Category</label>
                  <select className="input-athletic" style={{ paddingLeft: 12 }} value={expenseForm.category} onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}>
                    <option value="ELECTRICITY">Electricity Bill</option>
                    <option value="EQUIPMENT_REPAIR">Equipment Repair</option>
                    <option value="CLEANING">Cleaning</option>
                    <option value="MAINTENANCE">Maintenance</option>
                    <option value="STAFF">Staff Expenses</option>
                    <option value="RENT">Rent</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="label-athletic">Amount (₹) *</label>
                  <input type="number" className="input-athletic" style={{ paddingLeft: 12 }} value={expenseForm.amount} onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })} required />
                </div>
                <div className="col-md-6">
                  <label className="label-athletic">Date</label>
                  <input type="date" className="input-athletic" style={{ paddingLeft: 12 }} value={expenseForm.expenseDate} onChange={(e) => setExpenseForm({ ...expenseForm, expenseDate: e.target.value })} />
                </div>
                <div className="col-md-6">
                  <label className="label-athletic">Notes</label>
                  <input type="text" className="input-athletic" style={{ paddingLeft: 12 }} value={expenseForm.notes} onChange={(e) => setExpenseForm({ ...expenseForm, notes: e.target.value })} />
                </div>
                <div className="col-12 d-flex justify-content-end gap-2 mt-3">
                  <button type="button" className="btn btn-secondary-sm" onClick={() => setShowExpenseModal(false)}>Cancel</button>
                  <button type="submit" className="btn-red">Save Expense</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =====================================
  // TAB 10: PRODUCTS & INVENTORY
  // =====================================
  if (activeTab === 'Products') {
    const lowStock = products.filter((p) => p.stock <= (p.minStockAlert || 5));
    return (
      <div className="content-card">
        <div className="card-header-clean flex-wrap gap-3">
          <div>
            <h3 className="card-title">Products & Inventory ({products.length})</h3>
            <p className="text-muted small m-0">Supplements, gym gloves, shaker bottles, apparel & low stock alerts</p>
          </div>
          <button
            className="btn-red"
            onClick={() => {
              setEditingProduct(null);
              setProductForm({ name: '', category: 'SUPPLEMENTS', price: '', stock: '', minStockAlert: 5, sku: '' });
              setShowProductModal(true);
            }}
          >
            <Plus size={16} /> Add Product
          </button>
        </div>

        {lowStock.length > 0 && (
          <div className="alert alert-warning d-flex align-items-center gap-2 py-2 mb-3">
            <AlertTriangle size={18} />
            <span><strong>Low Stock Alert:</strong> {lowStock.map((p) => `${p.name} (${p.stock} left)`).join(', ')}</span>
          </div>
        )}

        <div className="table-responsive">
          <table className="custom-table align-middle">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th className="text-end">POS & Stock</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p._id}>
                  <td className="text-white fw-bold">{p.name}</td>
                  <td><span className="badge badge-owner">{p.category}</span></td>
                  <td className="text-success fw-bold">₹{p.price}</td>
                  <td className="text-white fw-bold">{p.stock} units</td>
                  <td>
                    {p.stock <= (p.minStockAlert || 5) ? (
                      <span className="badge badge-danger">LOW STOCK</span>
                    ) : (
                      <span className="badge badge-success">IN STOCK</span>
                    )}
                  </td>
                  <td className="text-end">
                    <button className="btn btn-sm btn-success me-1" onClick={() => handleProductSale(p)} disabled={p.stock <= 0}>
                      <ShoppingCart size={13} /> Sell
                    </button>
                    <button className="btn btn-sm btn-outline-info me-1" onClick={() => handleRestockProduct(p)}>
                      + Stock
                    </button>
                    <button
                      className="btn btn-sm btn-outline-secondary border-dark text-white"
                      onClick={() => {
                        setEditingProduct(p);
                        setProductForm(p);
                        setShowProductModal(true);
                      }}
                    >
                      <Edit2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
              {products.length === 0 && (
                <tr><td colSpan="6" className="text-center py-4 text-muted">No products in inventory.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {showProductModal && (
          <div className="custom-modal-backdrop" onClick={() => setShowProductModal(false)}>
            <div className="custom-modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h4 className="m-0 text-white">{editingProduct ? 'Edit Product' : 'Add Product'}</h4>
                <button className="btn text-white p-1" onClick={() => setShowProductModal(false)}><X size={18} /></button>
              </div>
              <form onSubmit={handleSaveProduct} className="row g-3">
                <div className="col-md-6">
                  <label className="label-athletic">Product Name *</label>
                  <input type="text" className="input-athletic" style={{ paddingLeft: 12 }} value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} placeholder="e.g. Whey Protein 1kg" required />
                </div>
                <div className="col-md-6">
                  <label className="label-athletic">Category</label>
                  <select className="input-athletic" style={{ paddingLeft: 12 }} value={productForm.category} onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}>
                    <option value="SUPPLEMENTS">Protein Supplements</option>
                    <option value="ACCESSORIES">Gym Gloves & Accessories</option>
                    <option value="APPAREL">T-Shirts & Apparel</option>
                    <option value="BEVERAGES">Shakers & Beverages</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div className="col-md-4">
                  <label className="label-athletic">Price (₹) *</label>
                  <input type="number" className="input-athletic" style={{ paddingLeft: 12 }} value={productForm.price} onChange={(e) => setProductForm({ ...productForm, price: e.target.value })} required />
                </div>
                <div className="col-md-4">
                  <label className="label-athletic">Stock Qty *</label>
                  <input type="number" className="input-athletic" style={{ paddingLeft: 12 }} value={productForm.stock} onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })} required />
                </div>
                <div className="col-md-4">
                  <label className="label-athletic">Min Stock Alert</label>
                  <input type="number" className="input-athletic" style={{ paddingLeft: 12 }} value={productForm.minStockAlert} onChange={(e) => setProductForm({ ...productForm, minStockAlert: e.target.value })} />
                </div>
                <div className="col-12 d-flex justify-content-end gap-2 mt-3">
                  <button type="button" className="btn btn-secondary-sm" onClick={() => setShowProductModal(false)}>Cancel</button>
                  <button type="submit" className="btn-red">Save Product</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =====================================
  // TAB 11: EQUIPMENT MANAGEMENT
  // =====================================
  if (activeTab === 'Equipment') {
    return (
      <div className="content-card">
        <div className="card-header-clean flex-wrap gap-3">
          <div>
            <h3 className="card-title">Gym Equipment & Machines ({equipment.length})</h3>
            <p className="text-muted small m-0">Track treadmills, dumbbells, racks, repair requests & maintenance history</p>
          </div>
          <button
            className="btn-red"
            onClick={() => {
              setEditingEquipment(null);
              setEquipmentForm({ name: '', category: 'Cardio / Strength', brand: '', status: 'WORKING' });
              setShowEquipmentModal(true);
            }}
          >
            <Plus size={16} /> Add Equipment
          </button>
        </div>

        <div className="table-responsive">
          <table className="custom-table align-middle">
            <thead>
              <tr>
                <th>Machine / Equipment</th>
                <th>Category</th>
                <th>Brand</th>
                <th>Maintenance Logs</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {equipment.map((eq) => (
                <tr key={eq._id}>
                  <td className="text-white fw-bold">{eq.name}</td>
                  <td className="text-silver">{eq.category}</td>
                  <td className="text-muted">{eq.brand || '—'}</td>
                  <td className="text-muted small">{eq.maintenanceHistory?.length || 0} record(s)</td>
                  <td>
                    <span className={`badge ${eq.status === 'WORKING' ? 'badge-success' : eq.status === 'MAINTENANCE' ? 'bg-warning text-dark' : 'badge-danger'}`}>
                      {eq.status}
                    </span>
                  </td>
                  <td className="text-end">
                    <button className="btn btn-sm btn-outline-warning me-1" onClick={() => handleLogMaintenance(eq)}>
                      <Wrench size={13} /> Maintenance
                    </button>
                    <button
                      className="btn btn-sm btn-outline-secondary border-dark text-white"
                      onClick={() => {
                        setEditingEquipment(eq);
                        setEquipmentForm(eq);
                        setShowEquipmentModal(true);
                      }}
                    >
                      <Edit2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
              {equipment.length === 0 && (
                <tr><td colSpan="6" className="text-center py-4 text-muted">No equipment added yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {showEquipmentModal && (
          <div className="custom-modal-backdrop" onClick={() => setShowEquipmentModal(false)}>
            <div className="custom-modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h4 className="m-0 text-white">{editingEquipment ? 'Edit Equipment' : 'Add Gym Equipment'}</h4>
                <button className="btn text-white p-1" onClick={() => setShowEquipmentModal(false)}><X size={18} /></button>
              </div>
              <form onSubmit={handleSaveEquipment} className="row g-3">
                <div className="col-md-6">
                  <label className="label-athletic">Equipment Name *</label>
                  <input type="text" className="input-athletic" style={{ paddingLeft: 12 }} value={equipmentForm.name} onChange={(e) => setEquipmentForm({ ...equipmentForm, name: e.target.value })} placeholder="e.g. Commercial Treadmill T9" required />
                </div>
                <div className="col-md-6">
                  <label className="label-athletic">Category</label>
                  <input type="text" className="input-athletic" style={{ paddingLeft: 12 }} value={equipmentForm.category} onChange={(e) => setEquipmentForm({ ...equipmentForm, category: e.target.value })} />
                </div>
                <div className="col-md-6">
                  <label className="label-athletic">Brand</label>
                  <input type="text" className="input-athletic" style={{ paddingLeft: 12 }} value={equipmentForm.brand} onChange={(e) => setEquipmentForm({ ...equipmentForm, brand: e.target.value })} placeholder="e.g. Life Fitness" />
                </div>
                <div className="col-md-6">
                  <label className="label-athletic">Status</label>
                  <select className="input-athletic" style={{ paddingLeft: 12 }} value={equipmentForm.status} onChange={(e) => setEquipmentForm({ ...equipmentForm, status: e.target.value })}>
                    <option value="WORKING">Working</option>
                    <option value="MAINTENANCE">In Maintenance</option>
                    <option value="OUT_OF_ORDER">Out of Order</option>
                  </select>
                </div>
                <div className="col-12 d-flex justify-content-end gap-2 mt-3">
                  <button type="button" className="btn btn-secondary-sm" onClick={() => setShowEquipmentModal(false)}>Cancel</button>
                  <button type="submit" className="btn-red">Save Equipment</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =====================================
  // TAB 12: REPORTS & ANALYTICS
  // =====================================
  if (activeTab === 'Reports') {
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const filteredMem = members.filter((m) => {
      const d = new Date(m.createdAt);
      return d.getMonth() === Number(reportMonth) && d.getFullYear() === Number(reportYear);
    });
    const filteredRev = payments
      .filter((p) => {
        const d = new Date(p.paymentDate || p.createdAt);
        return p.status === 'COMPLETED' && d.getMonth() === Number(reportMonth) && d.getFullYear() === Number(reportYear);
      })
      .reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const filteredExp = expenses
      .filter((e) => {
        const d = new Date(e.expenseDate || e.createdAt);
        return d.getMonth() === Number(reportMonth) && d.getFullYear() === Number(reportYear);
      })
      .reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const pendingAmt = payments.filter((p) => p.status === 'PENDING').reduce((s, p) => s + (Number(p.amount) || 0), 0);

    return (
      <div className="content-card">
        <div className="card-header-clean flex-wrap gap-3">
          <div>
            <h3 className="card-title">Branch Performance Reports & Analytics</h3>
            <p className="text-muted small m-0">Monthly revenue, member growth, expenses, trainers & inventory reports</p>
          </div>
          <div className="d-flex gap-2">
            <select className="input-athletic py-1" style={{ width: 140, paddingLeft: 10 }} value={reportMonth} onChange={(e) => setReportMonth(e.target.value)}>
              {months.map((m, idx) => <option key={m} value={idx}>{m}</option>)}
            </select>
            <input type="number" className="input-athletic py-1" style={{ width: 90, paddingLeft: 10 }} value={reportYear} onChange={(e) => setReportYear(e.target.value)} />
          </div>
        </div>

        <div className="row g-3 mb-4">
          <div className="col-md-3">
            <div className="p-3 rounded border border-dark" style={{ background: '#0c1018' }}>
              <small className="text-muted">Total Members</small>
              <h3 className="text-white fw-bold m-0 mt-1">{members.length}</h3>
              <small className="text-success">+{filteredMem.length} new in {months[reportMonth]}</small>
            </div>
          </div>
          <div className="col-md-3">
            <div className="p-3 rounded border border-dark" style={{ background: '#0c1018' }}>
              <small className="text-muted">Month Revenue</small>
              <h3 className="text-success fw-bold m-0 mt-1">₹{filteredRev.toLocaleString()}</h3>
              <small className="text-muted">Completed Payments</small>
            </div>
          </div>
          <div className="col-md-3">
            <div className="p-3 rounded border border-dark" style={{ background: '#0c1018' }}>
              <small className="text-muted">Month Expenses</small>
              <h3 className="text-danger fw-bold m-0 mt-1">₹{filteredExp.toLocaleString()}</h3>
              <small className="text-muted">Net: ₹{(filteredRev - filteredExp).toLocaleString()}</small>
            </div>
          </div>
          <div className="col-md-3">
            <div className="p-3 rounded border border-dark" style={{ background: '#0c1018' }}>
              <small className="text-muted">Pending Payments</small>
              <h3 className="text-warning fw-bold m-0 mt-1">₹{pendingAmt.toLocaleString()}</h3>
              <small className="text-muted">Dues to collect</small>
            </div>
          </div>
        </div>

        <div className="row g-3">
          <div className="col-md-6">
            <div className="p-3 rounded border border-dark" style={{ background: '#0c1018' }}>
              <h5 className="text-white mb-2">Trainer & Staff Summary</h5>
              <p className="text-muted small mb-1">Active Trainers: <strong className="text-white">{trainers.length}</strong></p>
              <p className="text-muted small mb-1">Total Branch Staff: <strong className="text-white">{staff.length}</strong></p>
              <p className="text-muted small m-0">Active Enquiries: <strong className="text-white">{leads.filter((l) => l.status !== 'CONVERTED' && l.status !== 'LOST').length}</strong></p>
            </div>
          </div>
          <div className="col-md-6">
            <div className="p-3 rounded border border-dark" style={{ background: '#0c1018' }}>
              <h5 className="text-white mb-2">Inventory & Equipment Health</h5>
              <p className="text-muted small mb-1">Products Listed: <strong className="text-white">{products.length}</strong></p>
              <p className="text-muted small mb-1">Working Equipment: <strong className="text-success">{equipment.filter((e) => e.status === 'WORKING').length}</strong></p>
              <p className="text-muted small m-0">Needs Maintenance: <strong className="text-warning">{equipment.filter((e) => e.status !== 'WORKING').length}</strong></p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =====================================
  // TAB 13: NOTIFICATIONS
  // =====================================
  if (activeTab === 'Notifications') {
    return (
      <div className="content-card">
        <div className="card-header-clean">
          <div>
            <h3 className="card-title">Branch Alerts & Notifications ({notifications.length})</h3>
            <p className="text-muted small m-0">Expiring memberships, pending payments, low stock & equipment alerts</p>
          </div>
          <button className="btn btn-outline-secondary btn-sm border-dark text-white" onClick={reloadAll}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        {notifications.length > 0 ? (
          <div className="d-flex flex-column gap-2">
            {notifications.map((n) => (
              <div key={n.id} className="p-3 rounded border border-dark d-flex align-items-start gap-3" style={{ background: '#0c1018' }}>
                <div className={`p-2 rounded ${n.type === 'ALERT' ? 'bg-danger bg-opacity-25 text-danger' : n.type === 'WARNING' ? 'bg-warning bg-opacity-25 text-warning' : 'bg-info bg-opacity-25 text-info'}`}>
                  <Bell size={18} />
                </div>
                <div>
                  <h6 className="text-white fw-bold m-0">{n.title}</h6>
                  <p className="text-muted small m-0 mt-1">{n.message}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-5 text-muted">
            <CheckCircle2 size={42} className="text-success mb-2" />
            <p>All clear! No pending alerts for your branch.</p>
          </div>
        )}
      </div>
    );
  }

  // =====================================
  // TAB 14: BRANCH SETTINGS
  // =====================================
  if (activeTab === 'Settings') {
    return (
      <div className="content-card" style={{ maxWidth: '820px' }}>
        <div className="card-header-clean">
          <div>
            <h3 className="card-title">Branch Configuration & Settings</h3>
            <p className="text-muted small m-0">Manage your branch contact details, timings, working days, and gym rules</p>
          </div>
          <span className="badge badge-owner">{branch?.name || 'Assigned Branch'}</span>
        </div>

        <form onSubmit={handleSaveSettings} className="row g-3">
          <div className="col-md-6">
            <label className="label-athletic">Branch Contact Phone</label>
            <input type="text" className="input-athletic" style={{ paddingLeft: 12 }} value={settingsForm.phone} onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })} />
          </div>
          <div className="col-md-6">
            <label className="label-athletic">Branch Email</label>
            <input type="email" className="input-athletic" style={{ paddingLeft: 12 }} value={settingsForm.email} onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })} />
          </div>
          <div className="col-12">
            <label className="label-athletic">Branch Address</label>
            <input type="text" className="input-athletic" style={{ paddingLeft: 12 }} value={settingsForm.address} onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })} />
          </div>
          <div className="col-md-4">
            <label className="label-athletic">Opening Time</label>
            <input type="text" className="input-athletic" style={{ paddingLeft: 12 }} value={settingsForm.openingTime} onChange={(e) => setSettingsForm({ ...settingsForm, openingTime: e.target.value })} />
          </div>
          <div className="col-md-4">
            <label className="label-athletic">Closing Time</label>
            <input type="text" className="input-athletic" style={{ paddingLeft: 12 }} value={settingsForm.closingTime} onChange={(e) => setSettingsForm({ ...settingsForm, closingTime: e.target.value })} />
          </div>
          <div className="col-md-4">
            <label className="label-athletic">Working Days</label>
            <input type="text" className="input-athletic" style={{ paddingLeft: 12 }} value={settingsForm.workingDays} onChange={(e) => setSettingsForm({ ...settingsForm, workingDays: e.target.value })} />
          </div>
          <div className="col-12">
            <label className="label-athletic">Branch Gym Rules</label>
            <textarea className="input-athletic" rows="3" style={{ paddingLeft: 12, paddingTop: 10 }} value={settingsForm.gymRules} onChange={(e) => setSettingsForm({ ...settingsForm, gymRules: e.target.value })} />
          </div>
          <div className="col-12 d-flex justify-content-end mt-3">
            <button type="submit" className="btn-red">
              <Save size={16} /> Save Branch Settings
            </button>
          </div>
        </form>
      </div>
    );
  }

  return null;
};
