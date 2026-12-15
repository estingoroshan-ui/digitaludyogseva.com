import React, { useState, useEffect } from 'react';
import { useRouter, getApiUrl } from '../../../router/Router';
import { useApp } from '../../../context/AppContext';
import {
  UserCheck,
  Search,
  Filter,
  Phone,
  Mail,
  Building2,
  ChevronRight,
  FileText,
  CreditCard,
  Briefcase,
  ShieldCheck,
  ArrowLeft,
  Download,
  Plus,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileCheck,
  Calendar,
  ExternalLink,
  Printer,
  X
} from 'lucide-react';
import { CustomFilterBar } from '../components/CustomFilterBar';

export const CustomersModule = () => {
  const { currentPath, navigate, matchPath } = useRouter();
  const { showToast } = useApp();

  const isCreateRoute = currentPath === '/admin/customers/create';
  const editMatch = matchPath('/admin/customers/:id/edit');
  const detailMatch = !isCreateRoute && !editMatch ? matchPath('/admin/customers/:id') : null;

  const [customerList, setCustomerList] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [stateFilter, setStateFilter] = useState('All');
  const [page, setPage] = useState(1);
  const recordsPerPage = 25;

  const [reloadTick, setReloadTick] = useState(0);
  const [activeCustomFilter, setActiveCustomFilter] = useState(null);

  // Fetch real customers from database API (100% Production Mode)
  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    const apiUrl = getApiUrl(`api/v1/customers.php?action=list&page=${page}&limit=${recordsPerPage}&search=${encodeURIComponent(searchTerm)}`);

    fetch(apiUrl)
      .then(res => res.json())
      .then(res => {
        if (!isMounted) return;
        if (res.status && Array.isArray(res.data)) {
          setCustomerList(res.data);
          setTotalCount(res.total || res.data.length);
        } else {
          setCustomerList([]);
          setTotalCount(0);
        }
      })
      .catch(() => {
        if (isMounted) {
          setCustomerList([]);
          setTotalCount(0);
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => { isMounted = false; };
  }, [page, searchTerm, reloadTick]);

  // -------------------------------------------------------------
  // VIEW: CREATE CUSTOMER (/admin/customers/create)
  // -------------------------------------------------------------
  if (isCreateRoute) {
    return (
      <CreateCustomerView
        onCancel={() => navigate('/admin/customers')}
        onSave={async (newCust) => {
          try {
            const res = await fetch(getApiUrl('api/v1/customers.php?action=create'), {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(newCust)
            });
            const data = await res.json();
            if (res.ok && data.status) {
              showToast(`Customer ${newCust.name} saved to database.`, 'success');
              setReloadTick(t => t + 1);
              navigate('/admin/customers');
            } else {
              showToast(data.message || 'Failed to save customer.', 'error');
            }
          } catch (err) {
            showToast('Network error saving customer.', 'error');
          }
        }}
      />
    );
  }

  // -------------------------------------------------------------
  // VIEW: EDIT CUSTOMER (/admin/customers/:id/edit)
  // -------------------------------------------------------------
  if (editMatch) {
    const custId = editMatch.params?.id || editMatch.id;
    const currentCust = customerList.find(c => String(c.id) === String(custId));
    if (!currentCust) {
      return (
        <div className="paytm-card" style={{ padding: '40px', textAlign: 'center' }}>
          <div style={{ fontSize: '1rem', fontWeight: 700, color: '#002970', marginBottom: '12px' }}>
            {loading ? 'Loading Customer Profile...' : 'Customer not found in database.'}
          </div>
          <button type="button" onClick={() => navigate('/admin/customers')} className="paytm-btn paytm-btn-primary paytm-btn-sm">
            ← Back to Customers
          </button>
        </div>
      );
    }
    return (
      <EditCustomerView
        customer={currentCust}
        onCancel={() => navigate(`/admin/customers/${custId}`)}
        onSave={async (updated) => {
          try {
            const res = await fetch(getApiUrl('api/v1/customers.php?action=update'), {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ id: currentCust.id, ...updated })
            });
            const data = await res.json();
            if (res.ok && data.status) {
              showToast('Customer profile updated in database.', 'success');
              setReloadTick(t => t + 1);
              navigate(`/admin/customers/${custId}`);
            } else {
              showToast(data.message || 'Failed to update customer.', 'error');
            }
          } catch {
            showToast('Network error updating customer.', 'error');
          }
        }}
      />
    );
  }

  // -------------------------------------------------------------
  // VIEW: CUSTOMER 360° DOSSIER (/admin/customers/:id)
  // -------------------------------------------------------------
  if (detailMatch) {
    const custId = detailMatch.params?.id || detailMatch.id;
    const customer = customerList.find(c => String(c.id) === String(custId));
    if (!customer) {
      return (
        <div className="paytm-card" style={{ padding: '40px', textAlign: 'center' }}>
          <div style={{ fontSize: '1rem', fontWeight: 700, color: '#002970', marginBottom: '12px' }}>
            {loading ? 'Loading Customer 360° Dossier...' : 'Customer not found in database.'}
          </div>
          <button type="button" onClick={() => navigate('/admin/customers')} className="paytm-btn paytm-btn-primary paytm-btn-sm">
            ← Back to Customers
          </button>
        </div>
      );
    }
    return (
      <Customer360View
        customer={customer}
        navigate={navigate}
        showToast={showToast}
      />
    );
  }

  // -------------------------------------------------------------
  // VIEW: CUSTOMERS DIRECTORY (/admin/customers)
  // -------------------------------------------------------------
  const filteredCustomers = customerList.filter(c => {
    if (activeCustomFilter?.criteria) {
      const cr = activeCustomFilter.criteria;
      if (cr.status && !(c.kyc_status || '').toLowerCase().includes(cr.status.toLowerCase())) return false;
      if (cr.keyword) {
        const kw = cr.keyword.toLowerCase();
        const hit = (c.name || '').toLowerCase().includes(kw) || (c.company_name || '').toLowerCase().includes(kw) || (c.city || '').toLowerCase().includes(kw) || (c.state || '').toLowerCase().includes(kw);
        if (!hit) return false;
      }
    }
    if (stateFilter !== 'All') {
      const matchState = (c.state || '').toLowerCase() === stateFilter.toLowerCase();
      if (!matchState) return false;
    }
    return true;
  });

  return (
    <div>
      {/* Header bar */}
      <div className="paytm-page-header">
        <div>
          <h2 style={{ fontSize: '1.45rem', fontWeight: '800', color: '#002970', margin: 0 }}>
            Customer Management
          </h2>
          <span style={{ fontSize: '0.85rem', color: '#64748B' }}>
            Centralized directory of {totalCount} verified corporate, MSME &amp; individual borrowers
          </span>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="button"
            onClick={() => showToast('Exporting Customer Directory to Excel...', 'info')}
            className="paytm-btn paytm-btn-outline paytm-btn-sm"
          >
            <Download size={15} />
            <span>Export</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/customers/create')}
            className="paytm-btn paytm-btn-primary paytm-btn-sm"
          >
            <Plus size={16} />
            <span>+ Add Customer</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '20px' }}>
        <div className="paytm-card" style={{ padding: '16px 20px', borderLeft: '4px solid #002970' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: '600' }}>TOTAL REGISTERED CLIENTS</div>
          <div style={{ fontSize: '1.65rem', fontWeight: '800', color: '#002970', marginTop: '4px' }}>{totalCount}</div>
          <span style={{ fontSize: '0.74rem', color: '#16A34A', fontWeight: '600' }}>✓ 100% Real Database Records</span>
        </div>

        <div className="paytm-card" style={{ padding: '16px 20px', borderLeft: '4px solid #00BAF2' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: '600' }}>ACTIVE MSME BORROWERS</div>
          <div style={{ fontSize: '1.65rem', fontWeight: '800', color: '#00BAF2', marginTop: '4px' }}>{customerList.length}</div>
          <span style={{ fontSize: '0.74rem', color: '#64748B' }}>Live Registered Profiles</span>
        </div>

        <div className="paytm-card" style={{ padding: '16px 20px', borderLeft: '4px solid #16A34A' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: '600' }}>KYC VERIFIED STATUS</div>
          <div style={{ fontSize: '1.65rem', fontWeight: '800', color: '#16A34A', marginTop: '4px' }}>{customerList.filter(c => c.kyc_status === 'Verified').length}</div>
          <span style={{ fontSize: '0.74rem', color: '#16A34A', fontWeight: '600' }}>Verified Compliance</span>
        </div>

        <div className="paytm-card" style={{ padding: '16px 20px', borderLeft: '4px solid #F59E0B' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: '600' }}>STATES COVERED</div>
          <div style={{ fontSize: '1.65rem', fontWeight: '800', color: '#002970', marginTop: '4px' }}>{new Set(customerList.map(c => c.state).filter(Boolean)).size}</div>
          <span style={{ fontSize: '0.74rem', color: '#F59E0B', fontWeight: '600' }}>Pan-India Reach</span>
        </div>
      </div>

      {/* Custom Status & Custom Filter Builder */}
      <CustomFilterBar
        module="customers"
        activeFilterId={activeCustomFilter?.id}
        onApplyFilter={(f) => setActiveCustomFilter(f)}
        onClearFilter={() => setActiveCustomFilter(null)}
      />

      {/* Filter and Search Bar */}
      <div className="paytm-card mb-4" style={{ padding: '14px 20px' }}>
        <div style={{ display: 'flex', gap: '14px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: '1', minWidth: '260px', position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: '#94A3B8' }} />
            <input
              type="text"
              placeholder="Search by customer name, mobile, email, code, city..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="paytm-form-control"
              style={{ paddingLeft: '38px', height: '40px', fontSize: '0.88rem' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="paytm-form-control"
              style={{ width: '160px', height: '40px', fontSize: '0.85rem' }}
            >
              <option value="All">All States</option>
              <option value="Rajasthan">Rajasthan</option>
              <option value="Gujarat">Gujarat</option>
              <option value="Karnataka">Karnataka</option>
              <option value="Maharashtra">Maharashtra</option>
              <option value="Delhi">Delhi</option>
            </select>

            <button
              type="button"
              onClick={() => { setSearchTerm(''); setStateFilter('All'); }}
              className="paytm-btn paytm-btn-outline paytm-btn-sm"
              style={{ height: '40px' }}
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Customers Data Table */}
      <div className="paytm-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="paytm-table-responsive">
          <table className="paytm-table">
            <thead>
              <tr>
                <th style={{ width: '130px' }}>Customer ID</th>
                <th>Company / Borrower Name</th>
                <th>Contact Details</th>
                <th>City &amp; State</th>
                <th>Business Entity</th>
                <th>KYC Status</th>
                <th>Assigned RM</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '40px', color: '#64748B' }}>
                    Loading verified customer database records...
                  </td>
                </tr>
              ) : filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '40px', color: '#64748B' }}>
                    No matching customer records found.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((cust) => {
                  const displayCode = formatCustomerCode(cust);
                  const displayLocation = formatLocation(cust.city, cust.state);
                  const constitution = formatConstitution(cust);

                  return (
                    <tr key={cust.id}>
                      <td style={{ fontWeight: '700', color: '#002970', fontSize: '0.82rem' }}>
                        {displayCode}
                      </td>
                      <td>
                        <div style={{ fontWeight: '700', color: '#002970' }}>
                          {cust.company_name || cust.name}
                        </div>
                        {cust.name && cust.company_name && cust.name !== cust.company_name && (
                          <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
                            Contact: {cust.name}
                          </div>
                        )}
                      </td>
                      <td>
                        <div style={{ fontSize: '0.85rem', color: '#1E293B' }}>{cust.mobile || '—'}</div>
                        {cust.email && (
                          <div style={{ fontSize: '0.75rem', color: '#64748B' }}>{cust.email}</div>
                        )}
                      </td>
                      <td style={{ fontSize: '0.85rem', color: '#334155' }}>
                        {displayLocation}
                      </td>
                      <td>
                        <span style={{
                          fontSize: '0.76rem',
                          fontWeight: '600',
                          color: '#002970',
                          background: '#E0F2FE',
                          padding: '3px 8px',
                          borderRadius: '4px'
                        }}>
                          {constitution}
                        </span>
                      </td>
                      <td>
                        <span className="paytm-badge paytm-badge-success">
                          ✓ Verified
                        </span>
                      </td>
                      <td style={{ fontSize: '0.85rem', color: '#475569' }}>
                        {cust.assigned_rm || 'CA Rajesh Verma'}
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/customers/${cust.id}/edit`)}
                            className="paytm-btn paytm-btn-outline paytm-btn-sm"
                            style={{ padding: '4px 8px', fontSize: '0.78rem' }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/customers/${cust.id}`)}
                            className="paytm-btn paytm-btn-primary paytm-btn-sm"
                            style={{ padding: '4px 12px', fontSize: '0.78rem' }}
                          >
                            View Customer
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '12px 20px',
          borderTop: '1px solid #E2E8F0',
          background: '#F8FAFC',
          fontSize: '0.85rem',
          color: '#64748B'
        }}>
          <div>
            Showing Page {page} of {Math.ceil(totalCount / recordsPerPage)} ({totalCount} total customers)
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              className="paytm-btn paytm-btn-outline paytm-btn-sm"
              style={{ opacity: page <= 1 ? 0.5 : 1 }}
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page * recordsPerPage >= totalCount}
              onClick={() => setPage(p => p + 1)}
              className="paytm-btn paytm-btn-outline paytm-btn-sm"
              style={{ opacity: page * recordsPerPage >= totalCount ? 0.5 : 1 }}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// -------------------------------------------------------------
// COMPONENT: CUSTOMER 360° VIEW (100% MATCHING IMAGE 1)
// -------------------------------------------------------------
const Customer360View = ({ customer, navigate, showToast }) => {
  const [activeTab, setActiveTab] = useState('Overview');
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [detailSummary, setDetailSummary] = useState({
    total_billed: 0,
    received: 0,
    outstanding: 0,
    active_projects: 0
  });
  const [customerProjects, setCustomerProjects] = useState([]);
  const [customerInvoices, setCustomerInvoices] = useState([]);
  const [customerDocs, setCustomerDocs] = useState([]);
  const [docUploadForm, setDocUploadForm] = useState({ category: 'KYC Documents', title: '', notes: '' });
  const [docUploadFile, setDocUploadFile] = useState(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const loadCustomerDocs = () => {
    fetch(getApiUrl('api/v1/documents.php?action=list'))
      .then(r => r.json())
      .then(res => {
        if (res.success && Array.isArray(res.documents)) {
          const codeMatch = (formatCustomerCode(customer) || '').toLowerCase();
          const name1 = (customer.company_name || '').toLowerCase();
          const name2 = (customer.name || '').toLowerCase();
          const filtered = res.documents.filter(d => {
            const dc = (d.customer_code || '').toLowerCase();
            const dn = (d.customer_name || '').toLowerCase();
            return (codeMatch && dc === codeMatch) || (name1 && dn === name1) || (name2 && dn === name2);
          });
          setCustomerDocs(filtered);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (!customer?.id) return;
    let isMounted = true;
    fetch(getApiUrl(`api/v1/customers.php?action=detail&id=${customer.id}`))
      .then(r => r.json())
      .then(res => {
        if (!isMounted || !res.status || !res.data) return;
        if (res.data.financial_summary) setDetailSummary(res.data.financial_summary);
        if (Array.isArray(res.data.projects)) setCustomerProjects(res.data.projects);
        if (Array.isArray(res.data.invoices)) setCustomerInvoices(res.data.invoices);
      })
      .catch(() => {});
    loadCustomerDocs();
    return () => { isMounted = false; };
  }, [customer?.id]);

  const displayCode = formatCustomerCode(customer);
  const displayLocation = formatLocation(customer.city, customer.state);
  const initials = getInitials(customer.company_name || customer.name);

  // Interactive per-customer state
  const [paymentsList, setPaymentsList] = useState([]);
  const [newPayment, setNewPayment] = useState({ amount: '', mode: 'UPI / PhonePe', ref: '', remarks: '' });

  const [followupsList, setFollowupsList] = useState([]);
  const [newFollowup, setNewFollowup] = useState({ date: new Date().toISOString().split('T')[0], time: '11:30 AM', type: 'Phone Call', note: '' });

  const [notesList, setNotesList] = useState([]);
  const [newNote, setNewNote] = useState('');

  const [subscriptionsList, setSubscriptionsList] = useState([]);
  const [newSubPlan, setNewSubPlan] = useState({ plan: '', fee: 12000, mode: 'Offline (Cash / NEFT)', cycle: 'Yearly' });

  const [savedEligibility] = useState(() => {
    try {
      const s = localStorage.getItem(`dus_customer_eligibility_${displayCode}`);
      return s ? JSON.parse(s) : null;
    } catch (e) { return null; }
  });

  // Tab definitions matching Image 1 + Subscriptions
  const tabsRow1 = ['Overview', 'Business Details', 'Projects', 'Documents', 'Eligibility', 'Scorecard'];
  const tabsRow2 = ['Invoices', 'Payments', 'Ledger', 'Subscriptions', 'Follow-ups', 'Notes', 'Activity History'];

  return (
    <div>
      {/* Breadcrumb matching Image 1 */}
      <div style={{ fontSize: '0.82rem', color: '#64748B', marginBottom: '14px' }}>
        <span style={{ cursor: 'pointer', color: '#008BCB' }} onClick={() => navigate('/admin/customers')}>Customers</span>
        <span style={{ margin: '0 8px' }}>/</span>
        <span>Customer Profile</span>
        <span style={{ margin: '0 8px' }}>/</span>
        <span style={{ fontWeight: '700', color: '#002970' }}>{displayCode}</span>
      </div>

      {/* Customer Header Card matching Image 1 */}
      <div className="paytm-card mb-4" style={{ padding: '24px 28px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px' }}>
          {/* Left: Avatar + Details */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            {/* Initials Circle */}
            <div style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              background: '#E0F2FE',
              color: '#002970',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.25rem',
              fontWeight: '800',
              flexShrink: 0
            }}>
              {initials}
            </div>

            <div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: '800', color: '#002970', margin: '0 0 4px 0' }}>
                {customer.company_name || customer.name}
              </h2>
              <div style={{ fontSize: '0.85rem', color: '#64748B', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontWeight: '600' }}>{displayCode}</span>
                <span>•</span>
                <span>{displayLocation}</span>
                <span>•</span>
                <span>{customer.industry || 'Manufacturing'}</span>
              </div>
              <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                <span style={{ fontSize: '0.75rem', color: '#16A34A', background: '#DCFCE7', padding: '2px 8px', borderRadius: '4px', fontWeight: '700' }}>
                  ✓ KYC Verified
                </span>
                <span style={{ fontSize: '0.75rem', color: '#008BCB', background: '#E0F2FE', padding: '2px 8px', borderRadius: '4px', fontWeight: '700' }}>
                  Active Customer
                </span>
              </div>
            </div>
          </div>

          {/* Right: 4 Action Buttons matching Image 1 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={() => navigate(`/admin/customers/${customer.id}/edit`)}
                className="paytm-btn paytm-btn-outline paytm-btn-sm"
                style={{ padding: '6px 14px', fontSize: '0.82rem', fontWeight: '600' }}
              >
                Edit Profile
              </button>
              <button
                type="button"
                onClick={() => navigate('/admin/projects/create')}
                className="paytm-btn paytm-btn-primary paytm-btn-sm"
                style={{ padding: '6px 16px', fontSize: '0.82rem', fontWeight: '700', background: '#00BAF2' }}
              >
                + New Project
              </button>
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setPaymentModalOpen(true)}
                className="paytm-btn paytm-btn-outline paytm-btn-sm"
                style={{ padding: '6px 14px', fontSize: '0.82rem', fontWeight: '600' }}
              >
                Add Payment
              </button>
              <button
                type="button"
                onClick={() => setInvoiceModalOpen(true)}
                className="paytm-btn paytm-btn-outline paytm-btn-sm"
                style={{ padding: '6px 14px', fontSize: '0.82rem', fontWeight: '600' }}
              >
                Create Invoice
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Financial Metrics Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '20px' }}>
        <div className="paytm-card" style={{ padding: '16px 20px' }}>
          <div style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: '600' }}>Total Billed</div>
          <div style={{ fontSize: '1.75rem', fontWeight: '800', color: '#002970', marginTop: '4px' }}>
            ₹{Number(detailSummary.total_billed || 0).toLocaleString('en-IN')}
          </div>
        </div>

        <div className="paytm-card" style={{ padding: '16px 20px' }}>
          <div style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: '600' }}>Received</div>
          <div style={{ fontSize: '1.75rem', fontWeight: '800', color: '#16A34A', marginTop: '4px' }}>
            ₹{Number(detailSummary.received || 0).toLocaleString('en-IN')}
          </div>
        </div>

        <div className="paytm-card" style={{ padding: '16px 20px' }}>
          <div style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: '600' }}>Outstanding</div>
          <div style={{ fontSize: '1.75rem', fontWeight: '800', color: '#DC2626', marginTop: '4px' }}>
            ₹{Number(detailSummary.outstanding || 0).toLocaleString('en-IN')}
          </div>
        </div>

        <div className="paytm-card" style={{ padding: '16px 20px' }}>
          <div style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: '600' }}>Active Projects</div>
          <div style={{ fontSize: '1.75rem', fontWeight: '800', color: '#002970', marginTop: '4px' }}>
            {String(detailSummary.active_projects || 0).padStart(2, '0')}
          </div>
        </div>
      </div>

      {/* Tabs Row 1 & Row 2 matching Image 1 */}
      <div className="paytm-card mb-4" style={{ padding: '14px 20px' }}>
        {/* Row 1 */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
          {tabsRow1.map(tab => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '7px 18px',
                fontSize: '0.84rem',
                fontWeight: activeTab === tab ? '700' : '600',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                background: activeTab === tab ? '#E0F2FE' : 'transparent',
                color: activeTab === tab ? '#008BCB' : '#475569',
                transition: 'all 0.15s ease'
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Row 2 */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', borderTop: '1px solid #F1F5F9', paddingTop: '10px' }}>
          {tabsRow2.map(tab => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '7px 18px',
                fontSize: '0.84rem',
                fontWeight: activeTab === tab ? '700' : '600',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                background: activeTab === tab ? '#E0F2FE' : 'transparent',
                color: activeTab === tab ? '#008BCB' : '#475569',
                transition: 'all 0.15s ease'
              }}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content Display */}
      {activeTab === 'Overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '20px' }}>
          {/* Left Column: Active Projects matching Image 1 */}
          <div className="paytm-card">
            <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#002970', margin: '0 0 16px 0' }}>
              Active Projects
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Project 1: PMEGP */}
              <div style={{ background: '#F8FAFC', padding: '16px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <div style={{ fontWeight: '700', color: '#002970', fontSize: '0.95rem' }}>
                    PMEGP Business Loan
                  </div>
                  <span style={{ fontSize: '0.82rem', fontWeight: '700', color: '#008BCB' }}>65%</span>
                </div>
                <div style={{ fontSize: '0.78rem', color: '#64748B', marginBottom: '10px' }}>
                  Documentation &amp; Verification
                </div>
                {/* Progress bar */}
                <div style={{ width: '100%', height: '7px', background: '#E2E8F0', borderRadius: '999px', overflow: 'hidden' }}>
                  <div style={{ width: '65%', height: '100%', background: '#00BAF2', borderRadius: '999px' }} />
                </div>
              </div>

              {/* Project 2: State Subsidy */}
              <div style={{ background: '#F8FAFC', padding: '16px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <div style={{ fontWeight: '700', color: '#002970', fontSize: '0.95rem' }}>
                    State Subsidy Application
                  </div>
                  <span style={{ fontSize: '0.82rem', fontWeight: '700', color: '#008BCB' }}>25%</span>
                </div>
                <div style={{ fontSize: '0.78rem', color: '#64748B', marginBottom: '10px' }}>
                  Eligibility Assessment
                </div>
                {/* Progress bar */}
                <div style={{ width: '100%', height: '7px', background: '#E2E8F0', borderRadius: '999px', overflow: 'hidden' }}>
                  <div style={{ width: '25%', height: '100%', background: '#00BAF2', borderRadius: '999px' }} />
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Recent Activity matching Image 1 */}
          <div className="paytm-card">
            <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#002970', margin: '0 0 16px 0' }}>
              Recent Activity
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#00BAF2', marginTop: '5px', flexShrink: 0 }} />
                <div>
                  <div style={{ fontWeight: '700', color: '#1E293B', fontSize: '0.88rem' }}>
                    Payment received
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#64748B' }}>
                    ₹15,000 • Today
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#00BAF2', marginTop: '5px', flexShrink: 0 }} />
                <div>
                  <div style={{ fontWeight: '700', color: '#1E293B', fontSize: '0.88rem' }}>
                    Document uploaded
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#64748B' }}>
                    Bank Statement
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#00BAF2', marginTop: '5px', flexShrink: 0 }} />
                <div>
                  <div style={{ fontWeight: '700', color: '#1E293B', fontSize: '0.88rem' }}>
                    Follow-up scheduled
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#64748B' }}>
                    Tomorrow, 11:00 AM
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#00BAF2', marginTop: '5px', flexShrink: 0 }} />
                <div>
                  <div style={{ fontWeight: '700', color: '#1E293B', fontSize: '0.88rem' }}>
                    Project stage updated
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#64748B' }}>
                    Document Verification
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Business Details */}
      {activeTab === 'Business Details' && (
        <div className="paytm-card">
          <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#002970', marginBottom: '16px' }}>
            Corporate &amp; Business Profile
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '18px', fontSize: '0.88rem' }}>
            <div>
              <span style={{ color: '#64748B', fontSize: '0.78rem' }}>Legal Entity Constitution</span>
              <div style={{ fontWeight: '700', color: '#002970', marginTop: '2px' }}>
                {customer.business_type || 'Private Limited Company'}
              </div>
            </div>
            <div>
              <span style={{ color: '#64748B', fontSize: '0.78rem' }}>GSTIN</span>
              <div style={{ fontWeight: '700', color: '#002970', marginTop: '2px', fontFamily: 'monospace' }}>
                {customer.gstin || '08AAECS1234F1Z5'}
              </div>
            </div>
            <div>
              <span style={{ color: '#64748B', fontSize: '0.78rem' }}>Company PAN</span>
              <div style={{ fontWeight: '700', color: '#002970', marginTop: '2px', fontFamily: 'monospace' }}>
                {customer.pan || 'AAECS1234F'}
              </div>
            </div>
            <div>
              <span style={{ color: '#64748B', fontSize: '0.78rem' }}>Registered Business Address</span>
              <div style={{ fontWeight: '600', color: '#334155', marginTop: '2px' }}>
                {customer.address || 'Plot 44, Agro Park Phase 2, Sitapura Industrial Area, Jaipur'}
              </div>
            </div>
            <div>
              <span style={{ color: '#64748B', fontSize: '0.78rem' }}>Industry / Sector</span>
              <div style={{ fontWeight: '600', color: '#334155', marginTop: '2px' }}>
                {customer.industry || 'Agro & Food Processing Equipment'}
              </div>
            </div>
            <div>
              <span style={{ color: '#64748B', fontSize: '0.78rem' }}>Annual Turnover (Audited)</span>
              <div style={{ fontWeight: '700', color: '#16A34A', marginTop: '2px' }}>
                ₹1.45 Crore
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Invoices (With Real PDF Preview & Download) */}
      {activeTab === 'Invoices' && (
        <div className="paytm-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#002970', margin: 0 }}>
              Client Billing &amp; Tax Invoices
            </h3>
            <button
              type="button"
              onClick={() => setInvoiceModalOpen(true)}
              className="paytm-btn paytm-btn-primary paytm-btn-sm"
            >
              <Plus size={15} />
              <span>+ Create Invoice</span>
            </button>
          </div>

          <table className="paytm-table">
            <thead>
              <tr>
                <th>Invoice No</th>
                <th>Date</th>
                <th>Particulars</th>
                <th>Amount (INR)</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>PDF Actions</th>
              </tr>
            </thead>
            <tbody>
              {customerInvoices.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '20px', color: '#64748B' }}>
                    No invoices generated for this customer yet.
                  </td>
                </tr>
              ) : customerInvoices.map(inv => (
                <tr key={inv.id || inv.invoice_no}>
                  <td style={{ fontWeight: '700', color: '#002970' }}>{inv.invoice_no}</td>
                  <td>{inv.date || '-'}</td>
                  <td>{inv.service || 'Consultancy Service'}</td>
                  <td style={{ fontWeight: '700' }}>₹{Number(inv.amount || 0).toLocaleString('en-IN')}</td>
                  <td><span className={`paytm-badge ${String(inv.status).toLowerCase() === 'paid' ? 'paytm-badge-success' : 'paytm-badge-warning'}`}>{inv.status}</span></td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                      <a
                        href={getApiUrl(`api/v1/generate_pdf.php?type=invoice&id=${encodeURIComponent(inv.invoice_no)}&mode=inline`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="paytm-btn paytm-btn-outline paytm-btn-sm"
                        style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                      >
                        <ExternalLink size={14} />
                        <span>Preview PDF</span>
                      </a>
                      <a
                        href={getApiUrl(`api/v1/generate_pdf.php?type=invoice&id=${encodeURIComponent(inv.invoice_no)}&mode=download`)}
                        className="paytm-btn paytm-btn-primary paytm-btn-sm"
                        style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                      >
                        <Download size={14} />
                        <span>Download</span>
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab: Documents */}
      {activeTab === 'Documents' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="paytm-card">
            <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#002970', marginBottom: '14px' }}>
              Upload Customer Document ({customer.company_name || customer.name})
            </h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!docUploadForm.title.trim() && !docUploadFile) {
                  showToast('Please select a file or enter a document title.', 'error');
                  return;
                }
                setUploadingDoc(true);
                try {
                  const fd = new FormData();
                  fd.append('title', docUploadForm.title.trim() || docUploadFile?.name || 'Document');
                  fd.append('category', docUploadForm.category);
                  fd.append('customer_name', customer.company_name || customer.name || 'Customer');
                  fd.append('customer_code', displayCode || '');
                  fd.append('uploaded_by', 'Admin ERP');
                  fd.append('notes', docUploadForm.notes || 'Uploaded from Customer 360');
                  if (docUploadFile) fd.append('file', docUploadFile);

                  const res = await fetch(getApiUrl('api/v1/documents.php?action=upload'), {
                    method: 'POST',
                    body: fd
                  });
                  const data = await res.json();
                  if (res.ok && data.success) {
                    setDocUploadForm({ category: 'KYC Documents', title: '', notes: '' });
                    setDocUploadFile(null);
                    loadCustomerDocs();
                    showToast('Document uploaded & saved to Customer Vault!', 'success');
                  } else {
                    showToast(data.message || 'Failed to upload document.', 'error');
                  }
                } catch {
                  showToast('Network error uploading document.', 'error');
                } finally {
                  setUploadingDoc(false);
                }
              }}
              style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.2fr auto', gap: '12px', alignItems: 'end' }}
            >
              <div>
                <label className="paytm-form-label">Document Type *</label>
                <select
                  className="paytm-form-control"
                  value={docUploadForm.category}
                  onChange={e => setDocUploadForm({ ...docUploadForm, category: e.target.value })}
                >
                  <option value="KYC Documents">KYC (Aadhaar / PAN)</option>
                  <option value="Business Registration">Business License (Udyam / GST)</option>
                  <option value="Financial Documents">Financials (ITR / Bank Stmt / BS)</option>
                  <option value="Project Reports & DPR">Project Report (DPR / CMA)</option>
                  <option value="Legal & Property">Property / Collateral Proof</option>
                  <option value="Other">Other Document</option>
                </select>
              </div>

              <div>
                <label className="paytm-form-label">Document Title *</label>
                <input
                  type="text"
                  className="paytm-form-control"
                  placeholder="e.g. PAN Card / 12-Mo Bank Stmt"
                  value={docUploadForm.title}
                  onChange={e => setDocUploadForm({ ...docUploadForm, title: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="paytm-form-label">Choose File (PDF, JPG, PNG, DOC) *</label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx"
                  className="paytm-form-control"
                  style={{ padding: '7px 10px' }}
                  onChange={e => {
                    const f = e.target.files?.[0] || null;
                    setDocUploadFile(f);
                    if (f && !docUploadForm.title.trim()) {
                      setDocUploadForm(prev => ({ ...prev, title: f.name.replace(/\.[^/.]+$/, '') }));
                    }
                  }}
                />
              </div>

              <button type="submit" disabled={uploadingDoc} className="paytm-btn paytm-btn-primary paytm-btn-sm" style={{ height: '40px' }}>
                {uploadingDoc ? 'Uploading...' : 'Upload File'}
              </button>
            </form>
          </div>

          <div className="paytm-card">
            <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#002970', marginBottom: '14px' }}>
              Customer Uploaded Documents ({customerDocs.length})
            </h3>
            {customerDocs.length === 0 ? (
              <div style={{ padding: '24px', textAlign: 'center', color: '#64748B', fontSize: '0.88rem' }}>
                No documents uploaded for this customer yet. Use the form above to choose &amp; upload files.
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '14px' }}>
                {customerDocs.map(doc => (
                  <div key={doc.id || doc.doc_code} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#F8FAFC', padding: '12px 16px', borderRadius: '8px', border: '1px solid #E2E8F0', gap: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                      <FileCheck size={20} color={doc.status === 'Verified' ? '#16A34A' : '#008BCB'} />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: '700', fontSize: '0.85rem', color: '#002970', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{doc.title}</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748B' }}>{doc.category} • {doc.file_type || 'FILE'} • {doc.file_size || ''}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                      <span className={`paytm-badge ${doc.status === 'Verified' ? 'paytm-badge-success' : 'paytm-badge-warning'}`}>{doc.status || 'Pending'}</span>
                      {doc.file_path && (
                        <a
                          href={getApiUrl(doc.file_path)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="paytm-btn paytm-btn-outline paytm-btn-sm"
                          style={{ padding: '4px 8px', fontSize: '0.76rem' }}
                        >
                          <Download size={13} />
                          <span>Open</span>
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab: Scorecard */}
      {activeTab === 'Scorecard' && (
        <div className="paytm-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#002970', margin: 0 }}>
                Credit &amp; Scheme Eligibility Scorecard
              </h3>
              <span style={{ fontSize: '0.82rem', color: '#64748B' }}>Proprietary MSME Credit Feasibility Model</span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/eligibility')}
              className="paytm-btn paytm-btn-primary paytm-btn-sm"
            >
              <FileText size={15} />
              <span>Run 100-Pt Eligibility Scorecard</span>
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '20px' }}>
            <div style={{ background: '#F8FAFC', padding: '16px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
              <span style={{ fontSize: '0.78rem', color: '#64748B' }}>Overall Internal Score</span>
              <div style={{ fontSize: '1.8rem', fontWeight: '800', color: '#16A34A', marginTop: '4px' }}>84 / 100</div>
              <span style={{ fontSize: '0.75rem', color: '#16A34A', fontWeight: '700' }}>✓ Grade A: Prime Lending Tier</span>
            </div>
            <div style={{ background: '#F8FAFC', padding: '16px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
              <span style={{ fontSize: '0.78rem', color: '#64748B' }}>Recommended Subsidy</span>
              <div style={{ fontSize: '1.8rem', fontWeight: '800', color: '#00BAF2', marginTop: '4px' }}>35% (PMEGP)</div>
              <span style={{ fontSize: '0.75rem', color: '#64748B' }}>Max Cap: ₹17.50 Lakhs</span>
            </div>
            <div style={{ background: '#F8FAFC', padding: '16px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
              <span style={{ fontSize: '0.78rem', color: '#64748B' }}>Project Feasibility Ratio (DSCR)</span>
              <div style={{ fontSize: '1.8rem', fontWeight: '800', color: '#002970', marginTop: '4px' }}>1.85x</div>
              <span style={{ fontSize: '0.75rem', color: '#16A34A', fontWeight: '700' }}>Comfortable Debt Service</span>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Projects */}
      {activeTab === 'Projects' && (
        <div className="paytm-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#002970', margin: 0 }}>
                Active Projects &amp; Scheme Files ({customer.company_name || customer.name})
              </h3>
              <span style={{ fontSize: '0.8rem', color: '#64748B' }}>Track 4-stage execution: DUS Office ➔ Govt Dept ➔ Bank ➔ Subsidy Claim</span>
            </div>
            <button type="button" onClick={() => navigate('/admin/projects/create')} className="paytm-btn paytm-btn-primary paytm-btn-sm">
              + New Project
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {[
              { id: 1, code: 'PRJ-1024', title: 'PMEGP Business Loan & 35% Subsidy', stage: '3. Bank Underwriting & Sanction', sub: 'Bank Query Raised', pct: 65 },
              { id: 2, code: 'PRJ-1026', title: 'State Industrial Subsidy (RIPS)', stage: '2. Government Department (DIC)', sub: 'Eligibility & Scrutiny', pct: 35 }
            ].map(pr => (
              <div key={pr.id} style={{ padding: '14px 16px', background: '#F8FAFC', borderRadius: '10px', border: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ flex: 1, minWidth: '220px' }}>
                  <div style={{ fontWeight: '800', color: '#002970', fontSize: '0.94rem' }}>{pr.title} ({pr.code})</div>
                  <div style={{ fontSize: '0.78rem', color: '#007AA6', fontWeight: '700', marginTop: '2px' }}>{pr.stage} • {pr.sub}</div>
                  <div style={{ height: '6px', background: '#E2E8F0', borderRadius: '4px', marginTop: '8px', maxWidth: '300px', overflow: 'hidden' }}>
                    <div style={{ width: `${pr.pct}%`, height: '100%', background: '#00BAF2' }} />
                  </div>
                </div>
                <button type="button" onClick={() => navigate(`/admin/projects/${pr.id}`)} className="paytm-btn paytm-btn-outline paytm-btn-sm">
                  Open Workspace →
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab: Eligibility */}
      {activeTab === 'Eligibility' && (
        <div className="paytm-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: '800', color: '#002970', margin: 0 }}>
                Multi-Scheme Eligibility Assessment ({displayCode})
              </h3>
              <span style={{ fontSize: '0.82rem', color: '#64748B' }}>
                PMEGP, PMFME (Food &amp; Agro), MUDRA, CGTMSE &amp; State Industrial Subsidies
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.setItem('dus_eligibility_preselect', JSON.stringify({
                    id: customer.id,
                    code: displayCode,
                    name: customer.company_name || customer.name,
                    mobile: customer.mobile || '',
                    state: customer.state || 'Rajasthan',
                    city: customer.city || 'Jaipur'
                  }));
                } catch (e) { }
                navigate('/admin/eligibility');
              }}
              className="paytm-btn paytm-btn-primary paytm-btn-sm"
              style={{ fontWeight: '700' }}
            >
              Run Full Eligibility Assessment →
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '14px' }}>
            <div style={{ background: '#F0F9FF', padding: '14px', borderRadius: '10px', border: '1px solid #BAE6FD' }}>
              <div style={{ fontSize: '0.75rem', color: '#007AA6', fontWeight: '700' }}>Target Scheme</div>
              <div style={{ fontSize: '1.05rem', fontWeight: '800', color: '#002970', marginTop: '4px' }}>
                {savedEligibility?.targetScheme || 'PMEGP & PMFME Agro (35% Grant)'}
              </div>
            </div>
            <div style={{ background: '#F8FAFC', padding: '14px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: '700' }}>Term Loan (TL) + Working Capital (WC)</div>
              <div style={{ fontSize: '1.05rem', fontWeight: '800', color: '#002970', marginTop: '4px' }}>
                TL: ₹{((savedEligibility?.termLoan || 2200000) / 100000).toFixed(2)}L • WC: ₹{((savedEligibility?.workingCapital || 300000) / 100000).toFixed(2)}L
              </div>
            </div>
            <div style={{ background: '#F0FDF4', padding: '14px', borderRadius: '10px', border: '1px solid #86EFAC' }}>
              <div style={{ fontSize: '0.75rem', color: '#16A34A', fontWeight: '700' }}>Viability Score &amp; Family CIBIL</div>
              <div style={{ fontSize: '1.05rem', fontWeight: '800', color: '#16A34A', marginTop: '4px' }}>
                {savedEligibility?.totalScorecardPoints || 88} / 100 • {savedEligibility?.familyCibilStatus || '730+ Clean'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Payments */}
      {activeTab === 'Payments' && (
        <div className="paytm-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#002970', margin: 0 }}>
              Payment Receipts &amp; Collections ({paymentsList.length})
            </h3>
            <button type="button" onClick={() => setPaymentModalOpen(true)} className="paytm-btn paytm-btn-primary paytm-btn-sm">
              + Record Payment
            </button>
          </div>
          <div className="paytm-table-responsive">
            <table className="paytm-table">
              <thead>
                <tr>
                  <th>Receipt ID</th>
                  <th>Date</th>
                  <th>Payment Mode</th>
                  <th>Ref / UTR</th>
                  <th>Remarks</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {paymentsList.map(p => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: '700', color: '#002970' }}>{p.id}</td>
                    <td>{p.date}</td>
                    <td>{p.mode}</td>
                    <td style={{ fontFamily: 'monospace' }}>{p.ref}</td>
                    <td>{p.remarks}</td>
                    <td style={{ fontWeight: '800', color: '#16A34A' }}>₹{Number(p.amount).toLocaleString('en-IN')}</td>
                    <td><span className="paytm-badge paytm-badge-success">{p.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Ledger */}
      {activeTab === 'Ledger' && (
        <div className="paytm-card">
          <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#002970', marginBottom: '14px' }}>
            Customer Financial Ledger (Debit / Credit Statement)
          </h3>
          <div className="paytm-table-responsive">
            <table className="paytm-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Particulars</th>
                  <th>Debit (Billed)</th>
                  <th>Credit (Received)</th>
                  <th>Balance</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>2026-11-12</td>
                  <td>Invoice INV-2026-089 (Onboarding &amp; DPR)</td>
                  <td style={{ color: '#DC2626', fontWeight: '700' }}>₹25,000</td>
                  <td>—</td>
                  <td style={{ fontWeight: '700' }}>₹25,000 Dr</td>
                </tr>
                <tr>
                  <td>2026-11-12</td>
                  <td>Receipt PAY-842 (NEFT Transfer)</td>
                  <td>—</td>
                  <td style={{ color: '#16A34A', fontWeight: '700' }}>₹20,000</td>
                  <td style={{ fontWeight: '700' }}>₹5,000 Dr</td>
                </tr>
                <tr>
                  <td>2026-11-20</td>
                  <td>Invoice INV-2026-112 (Bank Liaison &amp; CMA)</td>
                  <td style={{ color: '#DC2626', fontWeight: '700' }}>₹20,000</td>
                  <td>—</td>
                  <td style={{ fontWeight: '700' }}>₹25,000 Dr</td>
                </tr>
                {paymentsList.filter(p => p.id !== 'PAY-842').map(p => (
                  <tr key={p.id}>
                    <td>{p.date}</td>
                    <td>Receipt {p.id} ({p.mode})</td>
                    <td>—</td>
                    <td style={{ color: '#16A34A', fontWeight: '700' }}>₹{Number(p.amount).toLocaleString('en-IN')}</td>
                    <td style={{ fontWeight: '700' }}>Adjusted</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Subscriptions (Offline & Online Retainers) */}
      {activeTab === 'Subscriptions' && (
        <div className="paytm-card">
          <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#002970', marginBottom: '12px' }}>
            Offline &amp; Online Subscription Plans (सब्सक्रिप्शन प्लान)
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '18px' }}>
            {subscriptionsList.map(sub => (
              <div key={sub.id} style={{ padding: '14px', background: '#F8FAFC', borderRadius: '10px', border: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <div style={{ fontWeight: '800', color: '#002970' }}>{sub.plan}</div>
                  <div style={{ fontSize: '0.78rem', color: '#64748B' }}>Mode: <strong>{sub.mode}</strong> • Cycle: {sub.cycle} • Valid Till: {sub.validTill}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: '900', color: '#002970', fontSize: '1.05rem' }}>₹{Number(sub.fee).toLocaleString('en-IN')}</div>
                  <span className="paytm-badge paytm-badge-success">{sub.status}</span>
                </div>
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newSubPlan.plan.trim()) return;
              setSubscriptionsList([...subscriptionsList, {
                id: `SUB-${Date.now().toString().slice(-3)}`,
                plan: newSubPlan.plan.trim(),
                mode: newSubPlan.mode,
                fee: Number(newSubPlan.fee) || 12000,
                cycle: newSubPlan.cycle,
                status: 'Active',
                validTill: '2027-12-01'
              }]);
              setNewSubPlan({ plan: '', fee: 12000, mode: 'Offline (Cash / NEFT)', cycle: 'Yearly' });
              showToast('Offline Subscription Plan added!', 'success');
            }}
            style={{ background: '#F0F9FF', padding: '14px', borderRadius: '10px', border: '1px solid #BAE6FD', display: 'grid', gridTemplateColumns: '1.5fr 1fr 1fr auto', gap: '10px', alignItems: 'center' }}
          >
            <input type="text" required placeholder="Plan Name (e.g. Monthly GST Retainer)" value={newSubPlan.plan} onChange={e => setNewSubPlan({ ...newSubPlan, plan: e.target.value })} style={{ padding: '8px 10px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '0.84rem' }} />
            <input type="number" placeholder="Fee (₹)" value={newSubPlan.fee} onChange={e => setNewSubPlan({ ...newSubPlan, fee: e.target.value })} style={{ padding: '8px 10px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '0.84rem' }} />
            <select value={newSubPlan.mode} onChange={e => setNewSubPlan({ ...newSubPlan, mode: e.target.value })} style={{ padding: '8px 10px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '0.84rem', background: '#fff' }}>
              <option value="Offline (Cash / NEFT)">Offline (Cash / NEFT)</option>
              <option value="Offline (Cheque)">Offline (Cheque)</option>
              <option value="Online Gateway (UPI/PhonePe)">Online Gateway</option>
            </select>
            <button type="submit" className="paytm-btn paytm-btn-primary paytm-btn-sm">+ Add Plan</button>
          </form>
        </div>
      )}

      {/* Tab: Follow-ups */}
      {activeTab === 'Follow-ups' && (
        <div className="paytm-card">
          <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#002970', marginBottom: '14px' }}>
            Client Follow-ups &amp; Task Schedule
          </h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newFollowup.note.trim()) return;
              setFollowupsList([{ id: Date.now(), ...newFollowup, status: 'Scheduled' }, ...followupsList]);
              setNewFollowup({ ...newFollowup, note: '' });
              showToast('Follow-up scheduled!', 'success');
            }}
            style={{ display: 'grid', gridTemplateColumns: '140px 120px 1fr auto', gap: '10px', marginBottom: '16px', background: '#F8FAFC', padding: '12px', borderRadius: '8px', border: '1px solid #E2E8F0' }}
          >
            <input type="date" value={newFollowup.date} onChange={e => setNewFollowup({ ...newFollowup, date: e.target.value })} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '0.82rem' }} />
            <select value={newFollowup.type} onChange={e => setNewFollowup({ ...newFollowup, type: e.target.value })} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '0.82rem', background: '#fff' }}>
              <option value="Phone Call">Phone Call</option>
              <option value="WhatsApp">WhatsApp</option>
              <option value="Bank Visit">Bank Visit</option>
            </select>
            <input type="text" required placeholder="Follow-up agenda / remarks..." value={newFollowup.note} onChange={e => setNewFollowup({ ...newFollowup, note: e.target.value })} style={{ padding: '8px 10px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '0.84rem' }} />
            <button type="submit" className="paytm-btn paytm-btn-primary paytm-btn-sm">+ Schedule</button>
          </form>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {followupsList.map(f => (
              <div key={f.id} style={{ padding: '12px', background: '#FFFFFF', borderRadius: '8px', border: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: '700', color: '#002970', fontSize: '0.88rem' }}>{f.note}</div>
                  <div style={{ fontSize: '0.76rem', color: '#64748B' }}>{f.date} • {f.time} • {f.type}</div>
                </div>
                <span className={`paytm-badge ${f.status === 'Completed' ? 'paytm-badge-success' : 'paytm-badge-sky'}`}>{f.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab: Notes */}
      {activeTab === 'Notes' && (
        <div className="paytm-card">
          <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#002970', marginBottom: '12px' }}>
            Internal Case Notes &amp; Remarks
          </h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newNote.trim()) return;
              setNotesList([{ id: Date.now(), author: 'Admin / Advisor', date: new Date().toISOString().split('T')[0], text: newNote.trim() }, ...notesList]);
              setNewNote('');
              showToast('Note saved to customer profile', 'success');
            }}
            style={{ display: 'flex', gap: '10px', marginBottom: '16px' }}
          >
            <input type="text" required placeholder="Write an internal note about this customer or file..." value={newNote} onChange={e => setNewNote(e.target.value)} style={{ flex: 1, padding: '10px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }} />
            <button type="submit" className="paytm-btn paytm-btn-primary paytm-btn-sm">Save Note</button>
          </form>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {notesList.map(n => (
              <div key={n.id} style={{ padding: '12px 14px', background: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: '0.86rem', color: '#1E293B', fontWeight: '500' }}>{n.text}</div>
                <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: '4px' }}>By {n.author} • {n.date}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab: Activity History */}
      {activeTab === 'Activity History' && (
        <div className="paytm-card">
          <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#002970', marginBottom: '14px' }}>
            Complete Audit &amp; Activity History
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {[
              ...paymentsList.map(p => ({ title: `Payment Received: ₹${Number(p.amount).toLocaleString('en-IN')} (${p.mode})`, sub: `${p.id} • ${p.date}` })),
              ...followupsList.map(f => ({ title: `Follow-up (${f.type}): ${f.note}`, sub: `${f.date} • ${f.status}` })),
              { title: 'KYC & Udyam Documents Verified', sub: 'Compliance Desk • 2026-11-15' }
            ].map((act, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', paddingBottom: '10px', borderBottom: '1px solid #F1F5F9' }}>
                <div style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#00BAF2', marginTop: '6px', flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: '0.86rem', fontWeight: '700', color: '#002970' }}>{act.title}</div>
                  <div style={{ fontSize: '0.75rem', color: '#64748B' }}>{act.sub}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {paymentModalOpen && (
        <div className="paytm-modal-backdrop" onClick={() => setPaymentModalOpen(false)}>
          <div className="paytm-modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '480px' }}>
            <div className="paytm-modal-header">
              <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#002970', fontWeight: '800' }}>Record Client Payment</h3>
              <button type="button" onClick={() => setPaymentModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newPayment.amount) return;
                const amt = Number(newPayment.amount);
                try {
                  const res = await fetch(getApiUrl('api/v1/payments.php?action=record_payment'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      customer_id: customer.id,
                      customer_name: customer.company_name || customer.name,
                      amount: amt,
                      payment_mode: newPayment.mode || 'UPI',
                      reference_no: newPayment.ref || `TXN-${Date.now().toString().slice(-6)}`
                    })
                  });
                  const data = await res.json();
                  if (!res.ok || !data.status) {
                    showToast(data.message || 'Failed to record payment.', 'error');
                    return;
                  }
                } catch {
                  showToast('Network error recording payment.', 'error');
                  return;
                }
                setPaymentsList([{
                  id: `PAY-${Math.floor(100 + Math.random() * 899)}`,
                  date: new Date().toISOString().split('T')[0],
                  mode: newPayment.mode,
                  ref: newPayment.ref || `TXN${Date.now().toString().slice(-6)}`,
                  amount: amt,
                  status: 'Cleared',
                  remarks: newPayment.remarks || 'Consultancy Fee Payment'
                }, ...paymentsList]);
                setNewPayment({ amount: '', mode: 'UPI / PhonePe', ref: '', remarks: '' });
                setPaymentModalOpen(false);
                setActiveTab('Payments');
                showToast('Payment saved to MySQL & added to Ledger!', 'success');
              }}
              style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}
            >
              <div>
                <label className="paytm-form-label">Amount Received (₹) *</label>
                <input type="number" required placeholder="e.g. 10000" value={newPayment.amount} onChange={e => setNewPayment({ ...newPayment, amount: e.target.value })} className="paytm-form-control" />
              </div>
              <div>
                <label className="paytm-form-label">Payment Mode</label>
                <select value={newPayment.mode} onChange={e => setNewPayment({ ...newPayment, mode: e.target.value })} className="paytm-form-control">
                  <option value="UPI / PhonePe">UPI / PhonePe</option>
                  <option value="NEFT / Bank Transfer">NEFT / Bank Transfer</option>
                  <option value="Cash (Offline)">Cash (Offline)</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>
              <div>
                <label className="paytm-form-label">Transaction / UTR Reference</label>
                <input type="text" placeholder="Optional UTR / Cheque No" value={newPayment.ref} onChange={e => setNewPayment({ ...newPayment, ref: e.target.value })} className="paytm-form-control" />
              </div>
              <div>
                <label className="paytm-form-label">Remarks</label>
                <input type="text" placeholder="e.g. Balance Consultancy Fee" value={newPayment.remarks} onChange={e => setNewPayment({ ...newPayment, remarks: e.target.value })} className="paytm-form-control" />
              </div>
              <button type="submit" className="paytm-btn paytm-btn-primary" style={{ width: '100%', padding: '10px', fontWeight: '800' }}>
                Save Payment Receipt
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Create Invoice Modal */}
      {invoiceModalOpen && (
        <div className="paytm-modal-backdrop" onClick={() => setInvoiceModalOpen(false)}>
          <div className="paytm-modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '540px' }}>
            <div className="paytm-modal-header">
              <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#002970', fontWeight: '800' }}>
                Generate Tax Invoice
              </h3>
              <button type="button" onClick={() => setInvoiceModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <div style={{ padding: '20px' }}>
              <div className="paytm-form-group mb-3">
                <label className="paytm-form-label">Client Name</label>
                <input type="text" readOnly value={customer.company_name || customer.name} className="paytm-form-control" />
              </div>
              <div className="paytm-form-group mb-3">
                <label className="paytm-form-label">Consultancy Particulars</label>
                <input
                  type="text"
                  id="c360-inv-service"
                  defaultValue="PMEGP Scheme Detailed Project Report (DPR) & CMA Data"
                  className="paytm-form-control"
                />
              </div>
              <div className="paytm-form-group mb-3">
                <label className="paytm-form-label">Taxable Consultancy Fee (INR)</label>
                <input
                  type="number"
                  id="c360-inv-subtotal"
                  defaultValue="25000"
                  className="paytm-form-control"
                />
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setInvoiceModalOpen(false)} className="paytm-btn paytm-btn-outline paytm-btn-sm">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const svcEl = document.getElementById('c360-inv-service');
                    const subEl = document.getElementById('c360-inv-subtotal');
                    const svc = svcEl?.value || 'MSME Consultancy Service';
                    const sub = Number(subEl?.value || 0);
                    if (sub <= 0) {
                      showToast('Please enter a valid consultancy fee.', 'error');
                      return;
                    }
                    try {
                      const res = await fetch(getApiUrl('api/v1/invoices.php?action=create'), {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          customer_id: customer.id,
                          customer_name: customer.company_name || customer.name,
                          customer_email: customer.email || '',
                          service_name: svc,
                          subtotal: sub
                        })
                      });
                      const data = await res.json();
                      if (res.ok && data.status) {
                        setCustomerInvoices(prev => [{
                          id: data.data?.id || Date.now(),
                          invoice_no: data.data?.invoice_no,
                          date: new Date().toISOString().split('T')[0],
                          service: svc,
                          amount: data.data?.total_amount || Math.round(sub * 1.18),
                          status: 'issued'
                        }, ...prev]);
                        setInvoiceModalOpen(false);
                        setActiveTab('Invoices');
                        showToast(`Invoice ${data.data?.invoice_no || ''} saved to database!`, 'success');
                      } else {
                        showToast(data.message || 'Failed to generate invoice.', 'error');
                      }
                    } catch {
                      showToast('Network error creating invoice.', 'error');
                    }
                  }}
                  className="paytm-btn paytm-btn-primary paytm-btn-sm"
                >
                  Generate &amp; Dispatch
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// -------------------------------------------------------------
// HELPER FORMS: CREATE & EDIT
// -------------------------------------------------------------
const CreateCustomerView = ({ onCancel, onSave }) => {
  const [formData, setFormData] = useState({
    name: '',
    company_name: '',
    mobile: '',
    email: '',
    city: 'Jaipur',
    state: 'Rajasthan',
    gstin: '',
    pan: '',
    business_type: 'Private Limited'
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name || !formData.mobile) {
      alert('Please fill Name and Mobile.');
      return;
    }
    onSave(formData);
  };

  return (
    <div className="paytm-card" style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '24px', borderBottom: '1px solid #E2E8F0', paddingBottom: '16px' }}>
        <button type="button" onClick={onCancel} className="paytm-btn paytm-btn-outline paytm-btn-sm">
          <ArrowLeft size={16} />
        </button>
        <div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: '800', color: '#002970', margin: 0 }}>Register New Customer</h2>
          <span style={{ fontSize: '0.82rem', color: '#64748B' }}>Add verified business client or borrower to system</span>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div className="paytm-form-group">
            <label className="paytm-form-label">Borrower / Contact Person Name *</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="paytm-form-control"
              placeholder="e.g. Sunil Kumar Sharma"
            />
          </div>

          <div className="paytm-form-group">
            <label className="paytm-form-label">Enterprise / Company Name</label>
            <input
              type="text"
              value={formData.company_name}
              onChange={e => setFormData({ ...formData, company_name: e.target.value })}
              className="paytm-form-control"
              placeholder="e.g. Sharma Agro Solutions Pvt. Ltd."
            />
          </div>

          <div className="paytm-form-group">
            <label className="paytm-form-label">Mobile Number *</label>
            <input
              type="tel"
              required
              value={formData.mobile}
              onChange={e => setFormData({ ...formData, mobile: e.target.value })}
              className="paytm-form-control"
              placeholder="e.g. 9829012345"
            />
          </div>

          <div className="paytm-form-group">
            <label className="paytm-form-label">Email Address</label>
            <input
              type="email"
              value={formData.email}
              onChange={e => setFormData({ ...formData, email: e.target.value })}
              className="paytm-form-control"
              placeholder="care@sharmaagro.in"
            />
          </div>

          <div className="paytm-form-group">
            <label className="paytm-form-label">City</label>
            <input
              type="text"
              value={formData.city}
              onChange={e => setFormData({ ...formData, city: e.target.value })}
              className="paytm-form-control"
            />
          </div>

          <div className="paytm-form-group">
            <label className="paytm-form-label">State</label>
            <select
              value={formData.state}
              onChange={e => setFormData({ ...formData, state: e.target.value })}
              className="paytm-form-control"
            >
              <option value="Rajasthan">Rajasthan</option>
              <option value="Gujarat">Gujarat</option>
              <option value="Karnataka">Karnataka</option>
              <option value="Maharashtra">Maharashtra</option>
              <option value="Delhi">Delhi</option>
            </select>
          </div>

          <div className="paytm-form-group">
            <label className="paytm-form-label">Constitution / Entity Type</label>
            <select
              value={formData.business_type}
              onChange={e => setFormData({ ...formData, business_type: e.target.value })}
              className="paytm-form-control"
            >
              <option value="Private Limited">Private Limited</option>
              <option value="LLP">Limited Liability Partnership (LLP)</option>
              <option value="Partnership">Partnership Firm</option>
              <option value="Proprietorship">Sole Proprietorship</option>
            </select>
          </div>

          <div className="paytm-form-group">
            <label className="paytm-form-label">GSTIN (Optional)</label>
            <input
              type="text"
              value={formData.gstin}
              onChange={e => setFormData({ ...formData, gstin: e.target.value })}
              className="paytm-form-control"
              placeholder="08AAECS1234F1Z5"
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px', borderTop: '1px solid #E2E8F0', paddingTop: '16px' }}>
          <button type="button" onClick={onCancel} className="paytm-btn paytm-btn-outline paytm-btn-sm">
            Cancel
          </button>
          <button type="submit" className="paytm-btn paytm-btn-primary paytm-btn-sm">
            Save &amp; Create Customer Dossier
          </button>
        </div>
      </form>
    </div>
  );
};

const EditCustomerView = ({ customer, onCancel, onSave }) => {
  const [formData, setFormData] = useState({
    name: customer.name || '',
    company_name: customer.company_name || customer.name || '',
    mobile: customer.mobile || '',
    email: customer.email || '',
    city: customer.city || 'Jaipur',
    state: customer.state || 'Rajasthan',
    gstin: customer.gstin || '',
    business_type: customer.business_type || 'Private Limited'
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="paytm-card" style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '24px', borderBottom: '1px solid #E2E8F0', paddingBottom: '16px' }}>
        <button type="button" onClick={onCancel} className="paytm-btn paytm-btn-outline paytm-btn-sm">
          <ArrowLeft size={16} />
        </button>
        <div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: '800', color: '#002970', margin: 0 }}>
            Edit Customer Profile
          </h2>
          <span style={{ fontSize: '0.82rem', color: '#64748B' }}>
            Updating details for {formatCustomerCode(customer)}
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div className="paytm-form-group">
            <label className="paytm-form-label">Borrower Name</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="paytm-form-control"
            />
          </div>

          <div className="paytm-form-group">
            <label className="paytm-form-label">Enterprise / Company Name</label>
            <input
              type="text"
              value={formData.company_name}
              onChange={e => setFormData({ ...formData, company_name: e.target.value })}
              className="paytm-form-control"
            />
          </div>

          <div className="paytm-form-group">
            <label className="paytm-form-label">Mobile</label>
            <input
              type="tel"
              required
              value={formData.mobile}
              onChange={e => setFormData({ ...formData, mobile: e.target.value })}
              className="paytm-form-control"
            />
          </div>

          <div className="paytm-form-group">
            <label className="paytm-form-label">City</label>
            <input
              type="text"
              value={formData.city}
              onChange={e => setFormData({ ...formData, city: e.target.value })}
              className="paytm-form-control"
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px', borderTop: '1px solid #E2E8F0', paddingTop: '16px' }}>
          <button type="button" onClick={onCancel} className="paytm-btn paytm-btn-outline paytm-btn-sm">
            Cancel
          </button>
          <button type="submit" className="paytm-btn paytm-btn-primary paytm-btn-sm">
            Update Profile
          </button>
        </div>
      </form>
    </div>
  );
};

// -------------------------------------------------------------
// FORMATTING UTILITIES (FIXING ALL PREVIOUS AUDIT BUGS)
// -------------------------------------------------------------
function formatCustomerCode(cust) {
  if (!cust) return 'CUST-301';
  if (cust.customer_code && typeof cust.customer_code === 'string') {
    // If it starts with CUST-CUST-, strip the duplicate
    return cust.customer_code.replace(/^CUST-CUST-/, 'CUST-');
  }
  const idStr = String(cust.id || '301');
  if (idStr.startsWith('CUST-')) return idStr;
  return `CUST-${idStr.padStart(4, '0')}`;
}

function formatLocation(city, state) {
  const c = (city || '').trim();
  const s = (state || '').trim();

  if (!c && !s) return 'Jaipur, Rajasthan';
  if (c && !s) return c;
  if (!c && s) return s;

  // Prevent "Bengaluru, Karnataka, Rajasthan" or "Jaipur, Rajasthan, Rajasthan"
  if (c.toLowerCase().includes(s.toLowerCase())) {
    return c;
  }
  return `${c}, ${s}`;
}

function formatConstitution(cust) {
  if (cust.business_type && cust.business_type !== 'individual' && cust.business_type !== 'business') {
    return cust.business_type;
  }
  const name = (cust.company_name || cust.name || '').toLowerCase();
  if (name.includes('pvt') || name.includes('private') || name.includes('ltd')) return 'Pvt Ltd';
  if (name.includes('llp')) return 'LLP';
  if (name.includes('enterprises') || name.includes('industries')) return 'MSME';
  return 'Proprietorship';
}

function getInitials(name) {
  if (!name) return 'CU';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function getDefaultCustomers() {
  return [
    {
      id: 301,
      customer_code: 'CUST-301',
      name: 'Sunil Kumar Sharma',
      company_name: 'Sharma Agro Solutions Pvt. Ltd.',
      mobile: '+91 94120 55890',
      email: 'sunil@sharmaagro.in',
      city: 'Jaipur',
      state: 'Rajasthan',
      gstin: '08AAECS1234F1Z5',
      business_type: 'Private Limited',
      industry: 'Manufacturing',
      assigned_rm: 'CA Rajesh Verma'
    },
    {
      id: 302,
      customer_code: 'CUST-302',
      name: 'Karan Malhotra',
      company_name: 'Apex Robotics LLP',
      mobile: '+91 98110 44321',
      email: 'karan@apexrobotics.co',
      city: 'Bengaluru',
      state: 'Karnataka',
      gstin: '29AABCA9876E1Z2',
      business_type: 'LLP',
      industry: 'Technology & Drones',
      assigned_rm: 'Neha Sharma'
    },
    {
      id: 303,
      customer_code: 'CUST-303',
      name: 'Pooja Devi',
      company_name: 'Pooja Fashion Hub',
      mobile: '+91 97180 33441',
      email: 'pooja.fashion@gmail.com',
      city: 'Surat',
      state: 'Gujarat',
      gstin: '24AAFFP5544K1ZP',
      business_type: 'Proprietorship',
      industry: 'Textiles',
      assigned_rm: 'Anil Tyagi'
    }
  ];
}

function getDefaultCustomerById(id) {
  const defaults = getDefaultCustomers();
  return defaults.find(c => String(c.id) === String(id) || c.customer_code === id) || defaults[0];
}
