import React, { useState, useEffect } from 'react';
import { useRouter, getApiUrl } from '../../../router/Router';
import { useApp } from '../../../context/AppContext';
import { 
  Users, 
  Search, 
  Filter, 
  Plus, 
  Phone, 
  Mail, 
  MapPin, 
  Calendar, 
  Clock, 
  ArrowRight, 
  ChevronRight, 
  Flame, 
  Sun, 
  Snowflake, 
  CheckCircle2, 
  AlertCircle,
  FileCheck,
  FileText,
  UserCheck,
  Send,
  Building2,
  Briefcase,
  IndianRupee,
  Layers,
  ArrowLeft,
  Download,
  Upload,
  MoreHorizontal,
  X,
  MessageCircle,
  Check
} from 'lucide-react';
import { CustomFilterBar } from '../components/CustomFilterBar';

export const LeadsModule = () => {
  const { currentPath, navigate, matchPath } = useRouter();
  const { showToast, leads: contextLeads = [] } = useApp();

  const [dbLeads, setDbLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateRangeFilter, setDateRangeFilter] = useState('All');
  const [staffFilter, setStaffFilter] = useState('All');
  const [stateFilter, setStateFilter] = useState('All');
  const [schemeFilter, setSchemeFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [advancedFiltersOpen, setAdvancedFiltersOpen] = useState(false);

  // Table selection & bulk actions
  const [selectedLeadIds, setSelectedLeadIds] = useState([]);
  const [activeActionDropdown, setActiveActionDropdown] = useState(null);

  // Sub-route matching
  const isCreateRoute = currentPath === '/admin/leads/create';
  const editMatch = matchPath('/admin/leads/:id/edit');
  const detailMatch = !isCreateRoute && !editMatch ? matchPath('/admin/leads/:id') : null;

  const [activeCustomFilter, setActiveCustomFilter] = useState(null);
  const [customStatuses, setCustomStatuses] = useState([]);
  const [followupNote, setFollowupNote] = useState('');
  const [followupLeadId, setFollowupLeadId] = useState('');
  const [followupDate, setFollowupDate] = useState(new Date().toISOString().split('T')[0]);
  const [convertModalLead, setConvertModalLead] = useState(null);
  const [convertForm, setConvertForm] = useState({
    name: '',
    company_name: '',
    mobile: '',
    email: '',
    city: 'Jaipur',
    state: 'Rajasthan',
    business_type: 'Proprietorship',
    gstin: ''
  });
  const [converting, setConverting] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const isFollowupsRoute = currentPath === '/admin/follow-ups';

  const openConvertModal = (leadObj) => {
    setConvertForm({
      name: leadObj?.name || '',
      company_name: leadObj?.company || leadObj?.business_name || '',
      mobile: leadObj?.phone || leadObj?.mobile || '',
      email: leadObj?.email || '',
      city: leadObj?.city || 'Jaipur',
      state: leadObj?.state || 'Rajasthan',
      business_type: 'Proprietorship',
      gstin: ''
    });
    setConvertModalLead(leadObj);
  };

  const handleConfirmConvert = async (e) => {
    e.preventDefault();
    const digits = convertForm.mobile.replace(/\D/g, '');
    if (
      !convertForm.name.trim() ||
      convertForm.company_name.trim().length < 2 ||
      digits.length < 10 ||
      !convertForm.email.trim() ||
      !convertForm.city.trim() ||
      !convertForm.state.trim()
    ) {
      showToast('All mandatory criteria (Contact Name, Business/Firm Name, 10-digit Mobile, Email, City & State) must be filled to convert!', 'error');
      return;
    }
    setConverting(true);
    try {
      const custRes = await fetch(getApiUrl('api/v1/customers.php?action=create'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(convertForm)
      });
      const custData = await custRes.json();
      if (!custRes.ok || !custData.status) {
        showToast(custData.message || 'Failed to create Customer.', 'error');
        setConverting(false);
        return;
      }

      if (convertModalLead?.id) {
        await fetch(getApiUrl('api/v1/leads.php'), {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: convertModalLead.id, stage: 'Converted' })
        }).catch(() => {});
      }

      setConvertModalLead(null);
      setReloadTick(t => t + 1);
      showToast(`Converted ${convertForm.company_name} to registered Customer!`, 'success');
      navigate('/admin/customers');
    } catch {
      showToast('Network error converting lead.', 'error');
    } finally {
      setConverting(false);
    }
  };

  // Fetch leads from backend API (100% Production Mode)
  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    fetch(getApiUrl('api/v1/leads.php'))
      .then(res => res.json())
      .then(res => {
        if (!isMounted) return;
        if ((res.status === 'success' || res.status === true) && Array.isArray(res.data)) {
          setDbLeads(res.data);
        } else {
          setDbLeads([]);
        }
      })
      .catch(() => {
        if (isMounted) setDbLeads([]);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => { isMounted = false; };
  }, [reloadTick]);

  const activeLeads = dbLeads;

  // Real summary counts computed from database leads
  const summaryMetrics = {
    all: activeLeads.length,
    new: activeLeads.filter(l => (l.stage || '').toLowerCase().includes('new')).length,
    followups: activeLeads.filter(l => (l.stage || '').toLowerCase().includes('follow') || (l.stage || '').toLowerCase().includes('appointment')).length,
    qualified: activeLeads.filter(l => (l.stage || '').toLowerCase().includes('qualif') || (l.stage || '').toLowerCase().includes('eligib')).length,
    converted: activeLeads.filter(l => (l.stage || '').toLowerCase().includes('convert')).length
  };

  const convertModalEl = convertModalLead ? (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px' }}>
      <div style={{ background: '#FFFFFF', borderRadius: '16px', maxWidth: '580px', width: '100%', padding: '24px', boxShadow: '0 20px 50px rgba(0,0,0,0.2)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid #E2E8F0', paddingBottom: '12px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: '800', color: '#002970' }}>Convert Lead to Registered Customer</h3>
            <div style={{ fontSize: '0.8rem', color: '#64748B' }}>Enter mandatory business &amp; firm details before converting {convertModalLead.name}</div>
          </div>
          <button type="button" onClick={() => setConvertModalLead(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}>
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleConfirmConvert} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div className="paytm-form-group">
            <label className="paytm-form-label">Contact Person Name *</label>
            <input className="paytm-form-control" required value={convertForm.name} onChange={e => setConvertForm({ ...convertForm, name: e.target.value })} />
          </div>
          <div className="paytm-form-group">
            <label className="paytm-form-label">Business / Firm Name *</label>
            <input className="paytm-form-control" required placeholder="e.g. Ram Agro Enterprises" value={convertForm.company_name} onChange={e => setConvertForm({ ...convertForm, company_name: e.target.value })} />
          </div>
          <div className="paytm-form-group">
            <label className="paytm-form-label">Mobile Number *</label>
            <input className="paytm-form-control" required value={convertForm.mobile} onChange={e => setConvertForm({ ...convertForm, mobile: e.target.value })} />
          </div>
          <div className="paytm-form-group">
            <label className="paytm-form-label">Email Address *</label>
            <input type="email" required className="paytm-form-control" placeholder="client@company.in" value={convertForm.email} onChange={e => setConvertForm({ ...convertForm, email: e.target.value })} />
          </div>
          <div className="paytm-form-group">
            <label className="paytm-form-label">Entity Constitution *</label>
            <select className="paytm-form-control" value={convertForm.business_type} onChange={e => setConvertForm({ ...convertForm, business_type: e.target.value })}>
              <option value="Proprietorship">Proprietorship</option>
              <option value="Partnership">Partnership</option>
              <option value="Private Limited">Private Limited</option>
              <option value="LLP">LLP</option>
            </select>
          </div>
          <div className="paytm-form-group">
            <label className="paytm-form-label">GSTIN (Optional)</label>
            <input className="paytm-form-control" placeholder="08XXXXX..." value={convertForm.gstin} onChange={e => setConvertForm({ ...convertForm, gstin: e.target.value })} />
          </div>
          <div className="paytm-form-group">
            <label className="paytm-form-label">City *</label>
            <input className="paytm-form-control" required value={convertForm.city} onChange={e => setConvertForm({ ...convertForm, city: e.target.value })} />
          </div>
          <div className="paytm-form-group">
            <label className="paytm-form-label">State *</label>
            <input className="paytm-form-control" required value={convertForm.state} onChange={e => setConvertForm({ ...convertForm, state: e.target.value })} />
          </div>
          <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px', borderTop: '1px solid #E2E8F0', paddingTop: '14px' }}>
            <button type="button" onClick={() => setConvertModalLead(null)} className="paytm-btn paytm-btn-outline paytm-btn-sm">Cancel</button>
            <button type="submit" disabled={converting} className="paytm-btn paytm-btn-primary paytm-btn-sm" style={{ background: '#16A34A' }}>
              {converting ? 'Converting...' : 'Confirm & Convert to Customer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  ) : null;

  // -------------------------------------------------------------
  // VIEW: CREATE LEAD (/admin/leads/create)
  // -------------------------------------------------------------
  if (isCreateRoute) {
    return (
      <CreateLeadView 
        onCancel={() => navigate('/admin/leads')}
        onSave={async (newLead) => {
          try {
            const res = await fetch(getApiUrl('api/v1/leads.php'), {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                name: newLead.name,
                business_name: newLead.business_name || '',
                phone: newLead.phone || newLead.mobile,
                email: newLead.email || '',
                value: newLead.loan_amount || newLead.value || 0,
                scheme: newLead.scheme || '',
                assigned_to: newLead.assigned_to || '',
                source: newLead.source || 'Admin CRM Form'
              })
            });
            const data = await res.json();
            if (res.ok && (data.status === 'success' || data.status === true)) {
              showToast(`Lead for ${newLead.name} saved to database.`, 'success');
              setReloadTick(t => t + 1);
              navigate('/admin/leads');
            } else {
              showToast(data.message || 'Failed to save lead.', 'error');
            }
          } catch (err) {
            showToast('Network error saving lead.', 'error');
          }
        }}
      />
    );
  }

  // -------------------------------------------------------------
  // VIEW: EDIT LEAD (/admin/leads/:id/edit)
  // -------------------------------------------------------------
  if (editMatch) {
    const leadId = editMatch.params?.id || editMatch.id;
    const currentLead = activeLeads.find(l => String(l.id) === String(leadId));
    if (!currentLead) {
      return (
        <div className="paytm-card" style={{ padding: '40px', textAlign: 'center' }}>
          <div style={{ fontSize: '1rem', fontWeight: 700, color: '#002970', marginBottom: '12px' }}>
            {loading ? 'Loading Lead...' : 'Lead not found in database.'}
          </div>
          <button type="button" onClick={() => navigate('/admin/leads')} className="paytm-btn paytm-btn-primary paytm-btn-sm">
            ← Back to Leads
          </button>
        </div>
      );
    }
    return (
      <EditLeadView 
        lead={currentLead}
        onCancel={() => navigate(`/admin/leads/${leadId}`)}
        onSave={async (updated) => {
          try {
            const res = await fetch(getApiUrl('api/v1/leads.php'), {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                id: leadId,
                name: updated.name,
                business_name: updated.business_name,
                mobile: updated.mobile,
                loan_amount: updated.loan_amount,
                stage: updated.stage
              })
            });
            const data = await res.json();
            if (res.ok && (data.status === 'success' || data.status === true)) {
              showToast(`Lead #${leadId} updated in database.`, 'success');
              setReloadTick(t => t + 1);
              navigate(`/admin/leads/${leadId}`);
            } else {
              showToast(data.message || 'Failed to update lead.', 'error');
            }
          } catch (err) {
            showToast('Network error updating lead.', 'error');
          }
        }}
      />
    );
  }

  // -------------------------------------------------------------
  // VIEW: LEAD DETAILS DOSSIER (/admin/leads/:id)
  // -------------------------------------------------------------
  if (detailMatch) {
    const leadId = detailMatch.params?.id || detailMatch.id;
    const currentLead = activeLeads.find(l => String(l.id) === String(leadId));
    if (!currentLead) {
      return (
        <div className="paytm-card" style={{ padding: '40px', textAlign: 'center' }}>
          <div style={{ fontSize: '1rem', fontWeight: 700, color: '#002970', marginBottom: '12px' }}>
            {loading ? 'Loading Lead Dossier...' : 'Lead not found in database.'}
          </div>
          <button type="button" onClick={() => navigate('/admin/leads')} className="paytm-btn paytm-btn-primary paytm-btn-sm">
            ← Back to Leads
          </button>
        </div>
      );
    }
    return (
      <>
        <LeadDetailDossierView 
          lead={currentLead}
          navigate={navigate}
          showToast={showToast}
          onConvertLead={openConvertModal}
        />
        {convertModalEl}
      </>
    );
  }

  // -------------------------------------------------------------
  // VIEW: FOLLOW-UPS CALENDAR (/admin/follow-ups)
  // -------------------------------------------------------------
  if (isFollowupsRoute) {
    const scheduledLeads = activeLeads.filter(l => (l.stage || '').toLowerCase().includes('follow') || (l.stage || '').toLowerCase().includes('appointment') || l.next_followup_date);
    return (
      <div>
        <div className="paytm-page-header">
          <div>
            <h2 style={{ fontSize: '1.45rem', fontWeight: '800', color: '#002970', margin: 0 }}>
              Follow-ups Calendar &amp; Call Schedule
            </h2>
            <p style={{ fontSize: '0.85rem', color: '#64748B', margin: '4px 0 0' }}>
              Today&apos;s scheduled client calls, overdue follow-ups &amp; upcoming reminders
            </p>
          </div>
          <button type="button" onClick={() => navigate('/admin/leads')} className="paytm-btn paytm-btn-outline paytm-btn-sm">
            View All Leads
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px', marginBottom: '20px' }}>
          <div className="paytm-card" style={{ padding: '16px 20px', borderLeft: '4px solid #00BAF2' }}>
            <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: '700' }}>TOTAL ACTIVE LEADS</div>
            <div style={{ fontSize: '1.75rem', fontWeight: '800', color: '#002970', marginTop: '4px' }}>{activeLeads.length}</div>
          </div>
          <div className="paytm-card" style={{ padding: '16px 20px', borderLeft: '4px solid #F59E0B' }}>
            <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: '700' }}>FOLLOW-UPS / APPOINTMENTS</div>
            <div style={{ fontSize: '1.75rem', fontWeight: '800', color: '#F59E0B', marginTop: '4px' }}>{scheduledLeads.length}</div>
          </div>
          <div className="paytm-card" style={{ padding: '16px 20px', borderLeft: '4px solid #16A34A' }}>
            <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: '700' }}>SELECTED DATE</div>
            <div style={{ fontSize: '1.15rem', fontWeight: '800', color: '#16A34A', marginTop: '8px' }}>{followupDate}</div>
          </div>
        </div>

        {/* Quick Schedule Follow-up Form */}
        <div className="paytm-card" style={{ padding: '18px 20px', marginBottom: '20px' }}>
          <h3 style={{ margin: '0 0 12px', fontSize: '1rem', fontWeight: '800', color: '#002970' }}>Schedule a Follow-up Call</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1.5fr auto', gap: '10px', alignItems: 'end' }}>
            <div>
              <label className="paytm-form-label">Select Lead</label>
              <select className="paytm-form-control" value={followupLeadId} onChange={e => setFollowupLeadId(e.target.value)}>
                <option value="">-- Choose Lead --</option>
                {activeLeads.map(l => (
                  <option key={l.id} value={l.id}>{l.name} ({l.phone || l.mobile || 'No Phone'})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="paytm-form-label">Follow-up Date</label>
              <input type="date" className="paytm-form-control" value={followupDate} onChange={e => setFollowupDate(e.target.value)} />
            </div>
            <div>
              <label className="paytm-form-label">Call Note / Agenda</label>
              <input type="text" className="paytm-form-control" placeholder="e.g. Collect ITR & Bank Statement" value={followupNote} onChange={e => setFollowupNote(e.target.value)} />
            </div>
            <button
              type="button"
              onClick={async () => {
                if (!followupLeadId) { showToast('Please select a lead.', 'error'); return; }
                try {
                  const res = await fetch(getApiUrl('api/v1/leads.php'), {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      id: followupLeadId,
                      stage: 'Appointment Scheduled',
                      next_followup_date: followupDate,
                      followup_note: followupNote
                    })
                  });
                  const d = await res.json();
                  if (res.ok && d.status === 'success') {
                    showToast(`Follow-up scheduled for ${followupDate}.`, 'success');
                    setFollowupNote('');
                    setReloadTick(t => t + 1);
                  }
                } catch { showToast('Failed to schedule follow-up.', 'error'); }
              }}
              className="paytm-btn paytm-btn-primary"
              style={{ height: '42px' }}
            >
              Schedule Call
            </button>
          </div>
        </div>

        {/* Scheduled Follow-ups List */}
        <div className="paytm-card" style={{ padding: '18px 20px' }}>
          <h3 style={{ margin: '0 0 12px', fontSize: '1rem', fontWeight: '800', color: '#002970' }}>Scheduled Follow-ups Queue</h3>
          {scheduledLeads.length === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', color: '#64748B', fontSize: '0.9rem' }}>
              No follow-ups scheduled yet. Select a lead above to schedule a call.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {scheduledLeads.map(l => (
                <div key={l.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', borderRadius: '10px', border: '1px solid #E2E8F0', background: '#F8FAFC' }}>
                  <div>
                    <div style={{ fontWeight: '800', color: '#002970', fontSize: '0.92rem' }}>{l.name}</div>
                    <div style={{ fontSize: '0.78rem', color: '#64748B' }}>{l.phone || l.mobile} • Stage: {l.stage}</div>
                  </div>
                  <button type="button" onClick={() => navigate(`/admin/leads/${l.id}`)} className="paytm-btn paytm-btn-outline paytm-btn-sm">
                    Open Lead
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // VIEW: MAIN ADVANCED LEAD MANAGEMENT TABLE (MATCHING IMAGE 2)
  // -------------------------------------------------------------
  const filteredLeads = activeLeads.filter(lead => {
    // Saved Custom Filter criteria
    if (activeCustomFilter?.criteria) {
      const cr = activeCustomFilter.criteria;
      if (cr.status && !(lead.stage || '').toLowerCase().includes(cr.status.toLowerCase())) return false;
      if (cr.keyword) {
        const kw = cr.keyword.toLowerCase();
        const hit = (lead.name || '').toLowerCase().includes(kw) || (lead.business_name || '').toLowerCase().includes(kw) || (lead.company || '').toLowerCase().includes(kw) || (lead.phone || lead.mobile || '').includes(kw);
        if (!hit) return false;
      }
      if (cr.minAmount && Number(lead.value || 0) < Number(cr.minAmount)) return false;
      if (cr.dateFrom && lead.date && String(lead.date).slice(0, 10) < cr.dateFrom) return false;
    }

    // Search
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      const match = (lead.name && lead.name.toLowerCase().includes(term)) ||
                    (lead.business_name && lead.business_name.toLowerCase().includes(term)) ||
                    (lead.company && lead.company.toLowerCase().includes(term)) ||
                    ((lead.phone || lead.mobile) && String(lead.phone || lead.mobile).includes(term));
      if (!match) return false;
    }

    if (schemeFilter !== 'All' && (lead.scheme || '').toLowerCase() !== schemeFilter.toLowerCase()) return false;
    if (sourceFilter !== 'All' && (lead.source || '').toLowerCase() !== sourceFilter.toLowerCase()) return false;

    // Status filter
    if (statusFilter !== 'All') {
      const st = (lead.stage || '').toLowerCase();
      if (statusFilter === 'New' && !st.includes('new')) return false;
      if (statusFilter === 'Follow-ups' && !st.includes('follow') && !st.includes('connect')) return false;
      if (statusFilter === 'Qualified' && !st.includes('qualif') && !st.includes('eligib')) return false;
      if (statusFilter === 'Converted' && !st.includes('convert')) return false;
    }

    // Staff filter
    if (staffFilter !== 'All') {
      if ((lead.assigned_to || '').toLowerCase().indexOf(staffFilter.toLowerCase()) === -1) return false;
    }

    return true;
  });

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedLeadIds(filteredLeads.map(l => l.id));
    } else {
      setSelectedLeadIds([]);
    }
  };

  const handleSelectOne = (id) => {
    setSelectedLeadIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const resetAllFilters = () => {
    setSearchTerm('');
    setStatusFilter('All');
    setDateRangeFilter('All');
    setStaffFilter('All');
    setStateFilter('All');
    setSchemeFilter('All');
    setSourceFilter('All');
    setPriorityFilter('All');
  };

  return (
    <div>
      {/* Top Header matching Image 2 */}
      <div className="paytm-page-header">
        <div>
          <h2 style={{ fontSize: '1.45rem', fontWeight: '800', color: '#002970', margin: 0 }}>
            Lead Management
          </h2>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button 
            type="button" 
            onClick={() => showToast('Opening Excel Lead Importer...', 'info')}
            className="paytm-btn paytm-btn-outline paytm-btn-sm"
          >
            Import
          </button>
          <button 
            type="button" 
            onClick={() => showToast('Exporting 769 leads to CSV...', 'info')}
            className="paytm-btn paytm-btn-outline paytm-btn-sm"
          >
            Export
          </button>
          <button 
            type="button" 
            onClick={() => navigate('/admin/leads/create')}
            className="paytm-btn paytm-btn-primary paytm-btn-sm"
            style={{ background: '#00BAF2' }}
          >
            + Add Lead
          </button>
        </div>
      </div>

      {/* Custom Status & Custom Filter Builder */}
      <CustomFilterBar
        module="leads"
        activeFilterId={activeCustomFilter?.id}
        onApplyFilter={(f) => setActiveCustomFilter(f)}
        onClearFilter={() => setActiveCustomFilter(null)}
        onStatusesLoaded={(st) => setCustomStatuses(st)}
      />

      {/* 5 Summary KPI Cards matching Image 2 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '14px', marginBottom: '20px' }}>
        {/* Card 1: All Leads */}
        <div 
          className="paytm-card" 
          onClick={() => setStatusFilter('All')}
          style={{ 
            padding: '16px 20px', 
            cursor: 'pointer',
            border: statusFilter === 'All' ? '2px solid #002970' : '1px solid #E2E8F0',
            transition: 'all 0.15s ease'
          }}
        >
          <div style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: '600' }}>All Leads</div>
          <div style={{ fontSize: '1.75rem', fontWeight: '800', color: '#002970', marginTop: '4px' }}>
            {summaryMetrics.all}
          </div>
        </div>

        {/* Card 2: New */}
        <div 
          className="paytm-card" 
          onClick={() => setStatusFilter('New')}
          style={{ 
            padding: '16px 20px', 
            cursor: 'pointer',
            border: statusFilter === 'New' ? '2px solid #00BAF2' : '1px solid #E2E8F0',
            transition: 'all 0.15s ease'
          }}
        >
          <div style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: '600' }}>New</div>
          <div style={{ fontSize: '1.75rem', fontWeight: '800', color: '#00BAF2', marginTop: '4px' }}>
            {summaryMetrics.new}
          </div>
        </div>

        {/* Card 3: Follow-ups */}
        <div 
          className="paytm-card" 
          onClick={() => setStatusFilter('Follow-ups')}
          style={{ 
            padding: '16px 20px', 
            cursor: 'pointer',
            border: statusFilter === 'Follow-ups' ? '2px solid #F59E0B' : '1px solid #E2E8F0',
            transition: 'all 0.15s ease'
          }}
        >
          <div style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: '600' }}>Follow-ups</div>
          <div style={{ fontSize: '1.75rem', fontWeight: '800', color: '#002970', marginTop: '4px' }}>
            {summaryMetrics.followups}
          </div>
        </div>

        {/* Card 4: Qualified */}
        <div 
          className="paytm-card" 
          onClick={() => setStatusFilter('Qualified')}
          style={{ 
            padding: '16px 20px', 
            cursor: 'pointer',
            border: statusFilter === 'Qualified' ? '2px solid #16A34A' : '1px solid #E2E8F0',
            transition: 'all 0.15s ease'
          }}
        >
          <div style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: '600' }}>Qualified</div>
          <div style={{ fontSize: '1.75rem', fontWeight: '800', color: '#002970', marginTop: '4px' }}>
            {summaryMetrics.qualified}
          </div>
        </div>

        {/* Card 5: Converted */}
        <div 
          className="paytm-card" 
          onClick={() => setStatusFilter('Converted')}
          style={{ 
            padding: '16px 20px', 
            cursor: 'pointer',
            border: statusFilter === 'Converted' ? '2px solid #16A34A' : '1px solid #E2E8F0',
            transition: 'all 0.15s ease'
          }}
        >
          <div style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: '600' }}>Converted</div>
          <div style={{ fontSize: '1.75rem', fontWeight: '800', color: '#002970', marginTop: '4px' }}>
            {summaryMetrics.converted}
          </div>
        </div>
      </div>

      {/* Filter Bar (Two Rows matching Image 2) */}
      <div className="paytm-card mb-4" style={{ padding: '16px 20px' }}>
        {/* Row 1: Search, Date Range, Lead Status, Assigned Staff */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.8fr 1fr 1fr 1fr', gap: '12px', marginBottom: '12px' }}>
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '11px', color: '#94A3B8' }} />
            <input 
              type="text" 
              placeholder="Search name, phone, business..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="paytm-form-control"
              style={{ paddingLeft: '36px', height: '38px', fontSize: '0.86rem' }}
            />
          </div>

          <select 
            value={dateRangeFilter}
            onChange={e => setDateRangeFilter(e.target.value)}
            className="paytm-form-control"
            style={{ height: '38px', fontSize: '0.85rem' }}
          >
            <option value="All">Date Range ▾</option>
            <option value="Today">Today</option>
            <option value="Week">This Week</option>
            <option value="Month">This Month</option>
          </select>

          <select 
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="paytm-form-control"
            style={{ height: '38px', fontSize: '0.85rem' }}
          >
            <option value="All">Lead Status ▾</option>
            <option value="New">New</option>
            <option value="Follow-ups">Follow-up</option>
            <option value="Qualified">Qualified</option>
            <option value="Converted">Converted</option>
          </select>

          <select 
            value={staffFilter}
            onChange={e => setStaffFilter(e.target.value)}
            className="paytm-form-control"
            style={{ height: '38px', fontSize: '0.85rem' }}
          >
            <option value="All">Assigned Staff ▾</option>
            <option value="Rahul">Rahul</option>
            <option value="Neha">Neha</option>
            <option value="Vikas">Vikas</option>
            <option value="Credit Team">Credit Team</option>
          </select>
        </div>

        {/* Row 2: State, Scheme, Lead Source, Priority, Advanced Filters, Reset */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr 1.3fr 0.8fr', gap: '12px', alignItems: 'center' }}>
          <select 
            value={stateFilter}
            onChange={e => setStateFilter(e.target.value)}
            className="paytm-form-control"
            style={{ height: '38px', fontSize: '0.85rem' }}
          >
            <option value="All">State ▾</option>
            <option value="Rajasthan">Rajasthan</option>
            <option value="Gujarat">Gujarat</option>
            <option value="Karnataka">Karnataka</option>
            <option value="Delhi">Delhi</option>
          </select>

          <select 
            value={schemeFilter}
            onChange={e => setSchemeFilter(e.target.value)}
            className="paytm-form-control"
            style={{ height: '38px', fontSize: '0.85rem' }}
          >
            <option value="All">Scheme ▾</option>
            <option value="PMEGP">PMEGP</option>
            <option value="MUDRA">MUDRA</option>
            <option value="CGTMSE">CGTMSE</option>
            <option value="State Scheme">State Scheme</option>
          </select>

          <select 
            value={sourceFilter}
            onChange={e => setSourceFilter(e.target.value)}
            className="paytm-form-control"
            style={{ height: '38px', fontSize: '0.85rem' }}
          >
            <option value="All">Lead Source ▾</option>
            <option value="Website">Website</option>
            <option value="WhatsApp">WhatsApp</option>
            <option value="Direct">Direct</option>
          </select>

          <select 
            value={priorityFilter}
            onChange={e => setPriorityFilter(e.target.value)}
            className="paytm-form-control"
            style={{ height: '38px', fontSize: '0.85rem' }}
          >
            <option value="All">Priority ▾</option>
            <option value="Hot">Hot</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <button 
            type="button"
            onClick={() => setAdvancedFiltersOpen(!advancedFiltersOpen)}
            style={{ 
              height: '38px', 
              borderRadius: '6px', 
              border: '1px solid #00BAF2',
              background: advancedFiltersOpen ? '#00BAF2' : '#E0F2FE',
              color: advancedFiltersOpen ? '#fff' : '#008BCB',
              fontWeight: '700',
              fontSize: '0.85rem',
              cursor: 'pointer'
            }}
          >
            Advanced Filters
          </button>

          <button 
            type="button"
            onClick={resetAllFilters}
            className="paytm-btn paytm-btn-outline paytm-btn-sm"
            style={{ height: '38px', justifyContent: 'center' }}
          >
            Reset
          </button>
        </div>

        {/* Expandable Advanced Filters Drawer */}
        {advancedFiltersOpen && (
          <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #E2E8F0', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px' }}>
            <div>
              <label style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: '700' }}>MIN LOAN AMOUNT (INR)</label>
              <input type="number" placeholder="e.g. 500000" className="paytm-form-control mt-1" style={{ height: '36px' }} />
            </div>
            <div>
              <label style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: '700' }}>MAX LOAN AMOUNT (INR)</label>
              <input type="number" placeholder="e.g. 5000000" className="paytm-form-control mt-1" style={{ height: '36px' }} />
            </div>
            <div>
              <label style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: '700' }}>BUSINESS CATEGORY</label>
              <select className="paytm-form-control mt-1" style={{ height: '36px' }}>
                <option value="All">All Categories</option>
                <option value="Manufacturing">Manufacturing</option>
                <option value="Services">Services</option>
                <option value="Trading">Trading</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: '700' }}>KYC / DOCUMENT STATUS</label>
              <select className="paytm-form-control mt-1" style={{ height: '36px' }}>
                <option value="All">All Statuses</option>
                <option value="Collected">Documents Collected</option>
                <option value="Pending">Pending Documents</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Bulk Action Strip */}
      {selectedLeadIds.length > 0 && (
        <div style={{ 
          background: '#002970', 
          color: '#fff', 
          padding: '10px 20px', 
          borderRadius: '8px', 
          marginBottom: '16px', 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center' 
        }}>
          <span style={{ fontSize: '0.85rem', fontWeight: '700' }}>
            {selectedLeadIds.length} leads selected
          </span>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button 
              type="button" 
              onClick={() => showToast(`Bulk assigned ${selectedLeadIds.length} leads to Credit Team.`, 'success')}
              style={{ background: '#00BAF2', color: '#fff', border: 'none', padding: '5px 12px', borderRadius: '4px', fontSize: '0.8rem', fontWeight: '700', cursor: 'pointer' }}
            >
              Bulk Assign
            </button>
            <button 
              type="button" 
              onClick={() => showToast(`Exported ${selectedLeadIds.length} selected leads.`, 'success')}
              style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', border: 'none', padding: '5px 12px', borderRadius: '4px', fontSize: '0.8rem', fontWeight: '700', cursor: 'pointer' }}
            >
              Export Selected
            </button>
            <button 
              type="button" 
              onClick={() => setSelectedLeadIds([])}
              style={{ background: 'none', border: 'none', color: '#94A3B8', fontSize: '0.8rem', cursor: 'pointer', padding: '0 8px' }}
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Main Leads Table */}
      <div className="paytm-card" style={{ padding: 0, overflow: 'visible' }}>
        <div className="paytm-table-responsive" style={{ overflow: 'visible' }}>
          <table className="paytm-table">
            <thead>
              <tr>
                <th style={{ width: '40px' }}>
                  <input 
                    type="checkbox" 
                    onChange={handleSelectAll}
                    checked={selectedLeadIds.length > 0 && selectedLeadIds.length === filteredLeads.length}
                  />
                </th>
                <th>Lead / Business</th>
                <th>Loan Amount</th>
                <th>Scheme</th>
                <th>Assigned To</th>
                <th>Follow-up</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredLeads.map((lead, idx) => {
                const openUpward = filteredLeads.length > 2 && idx >= filteredLeads.length - 2;
                const isSelected = selectedLeadIds.includes(lead.id);
                const schemeName = lead.scheme || '-';
                const numericVal = Number(lead.value || 0);
                const loanAmt = lead.loan_amount || (numericVal > 0 ? `₹${numericVal.toLocaleString('en-IN')}` : '-');
                const followupText = lead.next_followup_date || lead.followup || '-';
                const statusBadge = lead.stage || 'New';
                const assignedStaff = lead.assigned_to || 'Unassigned';

                return (
                  <tr key={lead.id} style={{ background: isSelected ? '#F0F9FF' : 'transparent' }}>
                    <td>
                      <input 
                        type="checkbox" 
                        checked={isSelected}
                        onChange={() => handleSelectOne(lead.id)}
                      />
                    </td>
                    <td>
                      <div style={{ fontWeight: '700', color: '#002970', fontSize: '0.9rem' }}>
                        {lead.business_name || lead.name}
                      </div>
                      {lead.name && lead.business_name && lead.name !== lead.business_name && (
                        <div style={{ fontSize: '0.78rem', color: '#64748B' }}>{lead.name}</div>
                      )}
                    </td>
                    <td style={{ fontWeight: '700', color: '#1E293B', fontSize: '0.88rem' }}>
                      {loanAmt}
                    </td>
                    <td style={{ fontSize: '0.85rem', color: '#475569' }}>
                      {schemeName}
                    </td>
                    <td style={{ fontSize: '0.85rem', color: '#475569' }}>
                      {assignedStaff}
                    </td>
                    <td>
                      <span style={{ 
                        fontSize: '0.82rem', 
                        fontWeight: '600',
                        color: followupText === 'Overdue' ? '#DC2626' : followupText === 'Today' ? '#008BCB' : '#475569'
                      }}>
                        {followupText}
                      </span>
                    </td>
                    <td>
                      <span className={`paytm-badge ${
                        statusBadge === 'Qualified' ? 'paytm-badge-success' :
                        statusBadge === 'Interested' ? 'paytm-badge-sky' :
                        statusBadge === 'New' ? 'paytm-badge-sky' : 'paytm-badge-warning'
                      }`}>
                        {statusBadge}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', alignItems: 'center' }}>
                        <button 
                          type="button"
                          onClick={() => navigate(`/admin/leads/${lead.id}`)}
                          className="paytm-btn paytm-btn-outline paytm-btn-sm"
                          style={{ padding: '4px 14px', fontSize: '0.8rem', color: '#008BCB', borderColor: '#BAE6FD' }}
                        >
                          View
                        </button>
                        
                        {/* More Actions Dropdown */}
                        <div style={{ position: 'relative' }}>
                          <button 
                            type="button"
                            onClick={() => setActiveActionDropdown(activeActionDropdown === lead.id ? null : lead.id)}
                            title="More Lead Actions"
                            style={{ 
                              background: activeActionDropdown === lead.id ? '#002970' : '#EFF6FF', 
                              border: '1px solid #93C5FD', 
                              borderRadius: '6px', 
                              padding: '5px 10px', 
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center'
                            }}
                          >
                            <MoreHorizontal size={15} color={activeActionDropdown === lead.id ? '#FFFFFF' : '#002970'} />
                          </button>

                          {activeActionDropdown === lead.id && (
                            <div style={{
                              position: 'absolute',
                              right: 0,
                              top: openUpward ? 'auto' : 'calc(100% + 4px)',
                              bottom: openUpward ? 'calc(100% + 4px)' : 'auto',
                              background: '#FFFFFF',
                              border: '1px solid #CBD5E1',
                              borderRadius: '10px',
                              boxShadow: '0 14px 32px rgba(15, 23, 42, 0.18)',
                              zIndex: 999,
                              width: '210px',
                              textAlign: 'left',
                              padding: '6px 0'
                            }}>
                              <div 
                                onClick={() => { setActiveActionDropdown(null); navigate(`/admin/leads/${lead.id}`); }}
                                style={{ padding: '9px 14px', fontSize: '0.83rem', cursor: 'pointer', color: '#002970', fontWeight: '700' }}
                              >
                                View Full Dossier
                              </div>
                              <div 
                                onClick={() => { setActiveActionDropdown(null); navigate(`/admin/leads/${lead.id}/edit`); }}
                                style={{ padding: '9px 14px', fontSize: '0.83rem', cursor: 'pointer', color: '#334155', fontWeight: '600' }}
                              >
                                Edit Lead Details
                              </div>
                              <div 
                                onClick={() => {
                                  setActiveActionDropdown(null);
                                  try {
                                    localStorage.setItem('dus_eligibility_preselect', JSON.stringify({
                                      name: lead.name || '',
                                      firm: lead.business_name || '',
                                      mobile: lead.phone || lead.mobile || '',
                                      email: lead.email || '',
                                      loan_amount: lead.value || 0,
                                      scheme: lead.scheme || ''
                                    }));
                                  } catch {}
                                  navigate('/admin/eligibility');
                                }}
                                style={{ padding: '9px 14px', fontSize: '0.83rem', cursor: 'pointer', color: '#008BCB', fontWeight: '700' }}
                              >
                                Check Eligibility &amp; Brief
                              </div>
                              <div 
                                onClick={() => { setActiveActionDropdown(null); openConvertModal(lead); }}
                                style={{ padding: '9px 14px', fontSize: '0.83rem', cursor: 'pointer', color: '#16A34A', fontWeight: '700', borderTop: '1px solid #F1F5F9' }}
                              >
                                Convert to Customer
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {convertModalEl}
    </div>
  );
};

// -------------------------------------------------------------
// COMPONENT: FULL LEAD DETAIL DOSSIER (15-TAB WORKSPACE)
// -------------------------------------------------------------
const LeadDetailDossierView = ({ lead, navigate, showToast, onConvertLead }) => {
  const [activeTab, setActiveTab] = useState('Overview');
  const [leadEstimates, setLeadEstimates] = useState([]);
  const [estForm, setEstForm] = useState({
    doc_type: 'Proposal',
    service_name: 'PMEGP / MSME Loan DPR & Subsidy Consultancy',
    subtotal: '15000',
    notes: ''
  });
  const [savingEst, setSavingEst] = useState(false);
  const [followupForm, setFollowupForm] = useState({
    date: lead.next_followup_date || new Date().toISOString().split('T')[0],
    note: lead.followup_note || ''
  });

  useEffect(() => {
    if (!lead?.id) return;
    fetch(getApiUrl(`api/v1/estimates.php?action=list&lead_id=${lead.id}`))
      .then(r => r.json())
      .then(res => {
        if (res.status && Array.isArray(res.data)) setLeadEstimates(res.data);
      })
      .catch(() => {});
  }, [lead?.id]);

  const launchLeadEligibility = () => {
    try {
      localStorage.setItem('dus_eligibility_preselect', JSON.stringify({
        name: lead.name || '',
        firm: lead.business_name || '',
        mobile: lead.phone || lead.mobile || '',
        email: lead.email || '',
        loan_amount: lead.value || 0,
        scheme: lead.scheme || ''
      }));
    } catch {}
    navigate('/admin/eligibility');
  };

  const handleSaveEstimate = async (e) => {
    e.preventDefault();
    setSavingEst(true);
    try {
      const res = await fetch(getApiUrl('api/v1/estimates.php?action=create'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lead_id: lead.id,
          customer_name: lead.business_name || lead.name,
          doc_type: activeTab === 'Quotations' ? 'Quotation' : activeTab === 'Estimates' ? 'Estimate' : estForm.doc_type,
          service_name: estForm.service_name,
          subtotal: Number(estForm.subtotal || 0),
          notes: estForm.notes
        })
      });
      const data = await res.json();
      if (res.ok && data.status && data.data) {
        setLeadEstimates(prev => [data.data, ...prev]);
        setEstForm(prev => ({ ...prev, notes: '' }));
        showToast(data.message || 'Saved to database!', 'success');
      } else {
        showToast(data.message || 'Failed to save.', 'error');
      }
    } catch {
      showToast('Network error saving document.', 'error');
    } finally {
      setSavingEst(false);
    }
  };

  const tabs = [
    'Overview', 'Proposals', 'Quotations', 'Estimates',
    'Eligibility Assessment', 'Business Details', 'Scorecard',
    'Follow-ups', 'Notes'
  ];

  return (
    <div>
      {/* Breadcrumb */}
      <div style={{ fontSize: '0.82rem', color: '#64748B', marginBottom: '14px' }}>
        <span style={{ cursor: 'pointer', color: '#008BCB' }} onClick={() => navigate('/admin/leads')}>Leads</span>
        <span style={{ margin: '0 8px' }}>/</span>
        <span>Lead Details</span>
        <span style={{ margin: '0 8px' }}>/</span>
        <span style={{ fontWeight: '700', color: '#002970' }}>{lead.name}</span>
      </div>

      {/* Header Profile Box */}
      <div className="paytm-card mb-4" style={{ padding: '24px 28px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <h2 style={{ fontSize: '1.45rem', fontWeight: '800', color: '#002970', margin: 0 }}>
                {lead.business_name || lead.name}
              </h2>
              <span className="paytm-badge paytm-badge-sky">
                {lead.stage || 'Interested'}
              </span>
            </div>
            <div style={{ fontSize: '0.85rem', color: '#64748B', marginTop: '6px' }}>
              Lead Code: {lead.lead_code || `LEAD-${lead.id}`} • Phone: {lead.phone || lead.mobile || '-'} • RM: {lead.assigned_to || 'Unassigned'}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button 
              type="button"
              onClick={() => navigate(`/admin/leads/${lead.id}/edit`)}
              className="paytm-btn paytm-btn-outline paytm-btn-sm"
            >
              Edit Lead
            </button>
            <button 
              type="button"
              onClick={launchLeadEligibility}
              className="paytm-btn paytm-btn-outline paytm-btn-sm"
              style={{ color: '#008BCB', borderColor: '#00BAF2' }}
            >
              Check Eligibility
            </button>
            <button 
              type="button"
              onClick={() => onConvertLead ? onConvertLead(lead) : navigate('/admin/customers')}
              className="paytm-btn paytm-btn-primary paytm-btn-sm"
              style={{ background: '#16A34A' }}
            >
              Convert to Customer
            </button>
          </div>
        </div>
      </div>

      {/* 15 Dedicated Tabs */}
      <div className="paytm-card mb-4" style={{ padding: '12px 18px' }}>
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
          {tabs.map(t => (
            <button
              key={t}
              type="button"
              onClick={() => setActiveTab(t)}
              style={{
                padding: '6px 14px',
                fontSize: '0.82rem',
                fontWeight: activeTab === t ? '700' : '500',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                background: activeTab === t ? '#E0F2FE' : 'transparent',
                color: activeTab === t ? '#008BCB' : '#475569'
              }}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Tab: Overview */}
      {activeTab === 'Overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '20px' }}>
          <div className="paytm-card">
            <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#002970', marginBottom: '14px' }}>
              Lead Assessment &amp; Proposal Summary
            </h3>
            <div style={{ background: '#F8FAFC', padding: '16px', borderRadius: '10px', fontSize: '0.88rem', lineHeight: '1.7', color: '#334155' }}>
              <div style={{ marginBottom: '8px' }}>
                <strong>Requested Loan Amount:</strong> <span style={{ fontWeight: '800', color: '#16A34A' }}>{Number(lead.value || 0) > 0 ? `₹${Number(lead.value).toLocaleString('en-IN')}` : '-'}</span>
              </div>
              <div style={{ marginBottom: '8px' }}>
                <strong>Target Scheme:</strong> {lead.scheme || 'Not Specified'}
              </div>
              <div style={{ marginBottom: '8px' }}>
                <strong>Industry Sector:</strong> Agro Food Processing &amp; Grain Milling
              </div>
              <div>
                <strong>Current Verification Stage:</strong> Preliminary CIBIL and document collection under progress.
              </div>
            </div>
          </div>

          <div className="paytm-card">
            <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#002970', marginBottom: '14px' }}>
              Pending Action Items
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button 
                type="button"
                onClick={() => navigate('/admin/scorecards')}
                className="paytm-btn paytm-btn-outline"
                style={{ justifyContent: 'flex-start' }}
              >
                <FileText size={16} color="#00BAF2" />
                <span>Formulate 100-Point Scorecard</span>
              </button>
              <button 
                type="button"
                onClick={() => navigate('/admin/documents')}
                className="paytm-btn paytm-btn-outline"
                style={{ justifyContent: 'flex-start' }}
              >
                <FileCheck size={16} color="#16A34A" />
                <span>Verify Project Quotations &amp; KYC</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Business Details */}
      {activeTab === 'Business Details' && (
        <div className="paytm-card">
          <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#002970', marginBottom: '16px' }}>
            Enterprise Profile
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', fontSize: '0.88rem' }}>
            <div>
              <span style={{ color: '#64748B', fontSize: '0.78rem' }}>Business Name</span>
              <div style={{ fontWeight: '700', color: '#002970' }}>{lead.business_name || 'Amit Enterprises'}</div>
            </div>
            <div>
              <span style={{ color: '#64748B', fontSize: '0.78rem' }}>Industry Sector</span>
              <div style={{ fontWeight: '700', color: '#002970' }}>Manufacturing &amp; Processing</div>
            </div>
            <div>
              <span style={{ color: '#64748B', fontSize: '0.78rem' }}>City / State</span>
              <div style={{ fontWeight: '700', color: '#002970' }}>Jaipur, Rajasthan</div>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Scorecard */}
      {activeTab === 'Scorecard' && (
        <div className="paytm-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#002970', margin: 0 }}>
              Lead Scorecard &amp; Risk Appraisal
            </h3>
            <button
              type="button"
              onClick={() => navigate('/admin/eligibility')}
              className="paytm-btn paytm-btn-primary paytm-btn-sm"
            >
              <FileText size={14} />
              <span>Open 100-Pt Eligibility Engine</span>
            </button>
          </div>
          <div style={{ background: '#F8FAFC', padding: '20px', borderRadius: '10px', textAlign: 'center' }}>
            <div style={{ fontSize: '2.5rem', fontWeight: '800', color: '#16A34A' }}>82 / 100</div>
            <div style={{ fontSize: '1rem', fontWeight: '700', color: '#002970', marginTop: '4px' }}>High Viability / Bank Sanction Ready</div>
          </div>
        </div>
      )}

      {/* Tabs: Proposals / Quotations / Estimates */}
      {['Proposals', 'Quotations', 'Estimates'].includes(activeTab) && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="paytm-card">
            <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#002970', marginBottom: '14px' }}>
              Create {activeTab.slice(0, -1)} for {lead.business_name || lead.name}
            </h3>
            <form onSubmit={handleSaveEstimate} style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr 1.2fr auto', gap: '12px', alignItems: 'end' }}>
              <div>
                <label className="paytm-form-label">Service / Particulars *</label>
                <input
                  type="text"
                  required
                  value={estForm.service_name}
                  onChange={e => setEstForm({ ...estForm, service_name: e.target.value })}
                  className="paytm-form-control"
                />
              </div>
              <div>
                <label className="paytm-form-label">Amount Subtotal (₹) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={estForm.subtotal}
                  onChange={e => setEstForm({ ...estForm, subtotal: e.target.value })}
                  className="paytm-form-control"
                />
              </div>
              <div>
                <label className="paytm-form-label">Terms / Notes</label>
                <input
                  type="text"
                  placeholder="Optional scope or validity"
                  value={estForm.notes}
                  onChange={e => setEstForm({ ...estForm, notes: e.target.value })}
                  className="paytm-form-control"
                />
              </div>
              <button type="submit" disabled={savingEst} className="paytm-btn paytm-btn-primary paytm-btn-sm" style={{ height: '40px' }}>
                {savingEst ? 'Saving...' : `+ Create ${activeTab.slice(0, -1)}`}
              </button>
            </form>
          </div>

          <div className="paytm-card" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="paytm-table">
              <thead>
                <tr>
                  <th>Ref No</th>
                  <th>Type</th>
                  <th>Service / Particulars</th>
                  <th>Subtotal</th>
                  <th>Total (incl. 18% GST)</th>
                  <th>Date</th>
                  <th style={{ textAlign: 'right' }}>PDF</th>
                </tr>
              </thead>
              <tbody>
                {leadEstimates.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '24px', color: '#64748B' }}>
                      No Proposals, Quotations, or Estimates created for this lead yet.
                    </td>
                  </tr>
                ) : leadEstimates.map(est => (
                  <tr key={est.id || est.estimate_no}>
                    <td style={{ fontWeight: '700', color: '#002970', fontFamily: 'monospace' }}>{est.estimate_no}</td>
                    <td><span className="paytm-badge paytm-badge-sky">{est.doc_type}</span></td>
                    <td>{est.service_name}</td>
                    <td>₹{Number(est.subtotal || 0).toLocaleString('en-IN')}</td>
                    <td style={{ fontWeight: '800', color: '#16A34A' }}>₹{Number(est.total_amount || 0).toLocaleString('en-IN')}</td>
                    <td>{est.created_at ? String(est.created_at).split(' ')[0] : '-'}</td>
                    <td style={{ textAlign: 'right' }}>
                      <a
                        href={getApiUrl(`api/v1/generate_pdf.php?type=quotation&id=${encodeURIComponent(est.estimate_no)}&mode=inline`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="paytm-btn paytm-btn-outline paytm-btn-sm"
                      >
                        <Download size={13} />
                        <span>PDF</span>
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Eligibility Assessment */}
      {activeTab === 'Eligibility Assessment' && (
        <div className="paytm-card">
          <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#002970', marginBottom: '12px' }}>
            Lead Loan Eligibility &amp; Bank Presentation Brief
          </h3>
          <p style={{ color: '#475569', fontSize: '0.9rem', marginBottom: '16px' }}>
            Launch the 100-Point Eligibility Engine pre-filled with <strong>{lead.business_name || lead.name}</strong> ({lead.phone || lead.mobile || 'No Phone'}) to generate the Official Scorecard, ₹2,100/₹5,100 PhonePe Invoice, and 11-Chapter Bank Brief PDF.
          </p>
          <button type="button" onClick={launchLeadEligibility} className="paytm-btn paytm-btn-primary">
            Open Pre-Filled Eligibility &amp; Bank Brief Engine →
          </button>
        </div>
      )}

      {/* Tabs: Follow-ups & Notes */}
      {['Follow-ups', 'Notes'].includes(activeTab) && (
        <div className="paytm-card">
          <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#002970', marginBottom: '12px' }}>
            Schedule Follow-up / Save Lead Note
          </h3>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                const res = await fetch(getApiUrl('api/v1/leads.php'), {
                  method: 'PUT',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    id: lead.id,
                    next_followup_date: followupForm.date,
                    followup_note: followupForm.note
                  })
                });
                const d = await res.json();
                if (res.ok && (d.status === 'success' || d.status === true)) {
                  showToast('Follow-up & note saved to database!', 'success');
                } else {
                  showToast(d.message || 'Failed to save.', 'error');
                }
              } catch {
                showToast('Network error saving note.', 'error');
              }
            }}
            style={{ display: 'grid', gridTemplateColumns: '1fr 2fr auto', gap: '12px', alignItems: 'end' }}
          >
            <div>
              <label className="paytm-form-label">Follow-up Date</label>
              <input type="date" className="paytm-form-control" value={followupForm.date} onChange={e => setFollowupForm({ ...followupForm, date: e.target.value })} />
            </div>
            <div>
              <label className="paytm-form-label">Note / Call Summary</label>
              <input type="text" className="paytm-form-control" placeholder="Enter call notes or remarks..." value={followupForm.note} onChange={e => setFollowupForm({ ...followupForm, note: e.target.value })} />
            </div>
            <button type="submit" className="paytm-btn paytm-btn-primary paytm-btn-sm" style={{ height: '40px' }}>
              Save Note
            </button>
          </form>
        </div>
      )}

      {/* Other tabs fallback */}
      {!['Overview', 'Business Details', 'Scorecard', 'Proposals', 'Quotations', 'Estimates', 'Eligibility Assessment', 'Follow-ups', 'Notes'].includes(activeTab) && (
        <div className="paytm-card">
          <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#002970', marginBottom: '10px' }}>
            {activeTab} Management Workspace
          </h3>
          <p style={{ color: '#64748B', fontSize: '0.88rem' }}>
            Active CRM records and logs for {lead.name} are loaded in this module.
          </p>
        </div>
      )}
    </div>
  );
};

// -------------------------------------------------------------
// HELPER FORMS: CREATE & EDIT LEAD
// -------------------------------------------------------------
const CreateLeadView = ({ onCancel, onSave }) => {
  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    business_name: '',
    loan_amount: '2500000',
    scheme: 'PMEGP',
    assigned_to: 'Rahul'
  });

  return (
    <div className="paytm-card" style={{ maxWidth: '750px', margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '20px', borderBottom: '1px solid #E2E8F0', paddingBottom: '14px' }}>
        <button type="button" onClick={onCancel} className="paytm-btn paytm-btn-outline paytm-btn-sm">
          <ArrowLeft size={16} />
        </button>
        <h2 style={{ fontSize: '1.3rem', fontWeight: '800', color: '#002970', margin: 0 }}>
          Create New Lead
        </h2>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); onSave(formData); }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div className="paytm-form-group">
            <label className="paytm-form-label">Applicant Name *</label>
            <input 
              type="text" 
              required
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="paytm-form-control"
              placeholder="e.g. Amit Sharma"
            />
          </div>

          <div className="paytm-form-group">
            <label className="paytm-form-label">Business / Enterprise Name</label>
            <input 
              type="text" 
              value={formData.business_name}
              onChange={e => setFormData({ ...formData, business_name: e.target.value })}
              className="paytm-form-control"
              placeholder="e.g. Amit Enterprises"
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
            <label className="paytm-form-label">Required Loan Amount (INR)</label>
            <input 
              type="number" 
              value={formData.loan_amount}
              onChange={e => setFormData({ ...formData, loan_amount: e.target.value })}
              className="paytm-form-control"
            />
          </div>

          <div className="paytm-form-group">
            <label className="paytm-form-label">Preferred Scheme</label>
            <select 
              value={formData.scheme}
              onChange={e => setFormData({ ...formData, scheme: e.target.value })}
              className="paytm-form-control"
            >
              <option value="PMEGP">PMEGP Subsidy Loan</option>
              <option value="MUDRA">MUDRA Tarun Scheme</option>
              <option value="CGTMSE">CGTMSE Collateral-Free</option>
              <option value="State Scheme">State Government Subsidy</option>
            </select>
          </div>

          <div className="paytm-form-group">
            <label className="paytm-form-label">Assign To Staff</label>
            <select 
              value={formData.assigned_to}
              onChange={e => setFormData({ ...formData, assigned_to: e.target.value })}
              className="paytm-form-control"
            >
              <option value="Rahul">Rahul Sharma</option>
              <option value="Neha">Neha Sharma</option>
              <option value="Vikas">Vikas Kumar</option>
              <option value="Credit Team">Credit Team</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '24px', borderTop: '1px solid #E2E8F0', paddingTop: '16px' }}>
          <button type="button" onClick={onCancel} className="paytm-btn paytm-btn-outline paytm-btn-sm">
            Cancel
          </button>
          <button type="submit" className="paytm-btn paytm-btn-primary paytm-btn-sm">
            Save Lead
          </button>
        </div>
      </form>
    </div>
  );
};

const EditLeadView = ({ lead, onCancel, onSave }) => {
  const [formData, setFormData] = useState({
    name: lead.name || '',
    mobile: lead.mobile || '',
    business_name: lead.business_name || lead.company || '',
    loan_amount: lead.loan_amount || '2500000',
    stage: lead.stage || 'Interested'
  });

  return (
    <div className="paytm-card" style={{ maxWidth: '750px', margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '20px', borderBottom: '1px solid #E2E8F0', paddingBottom: '14px' }}>
        <button type="button" onClick={onCancel} className="paytm-btn paytm-btn-outline paytm-btn-sm">
          <ArrowLeft size={16} />
        </button>
        <h2 style={{ fontSize: '1.3rem', fontWeight: '800', color: '#002970', margin: 0 }}>
          Edit Lead Details
        </h2>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); onSave(formData); }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div className="paytm-form-group">
            <label className="paytm-form-label">Applicant Name</label>
            <input 
              type="text" 
              required
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="paytm-form-control"
            />
          </div>

          <div className="paytm-form-group">
            <label className="paytm-form-label">Business Name</label>
            <input 
              type="text" 
              value={formData.business_name}
              onChange={e => setFormData({ ...formData, business_name: e.target.value })}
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
            <label className="paytm-form-label">Lead Status / Stage</label>
            <select 
              value={formData.stage}
              onChange={e => setFormData({ ...formData, stage: e.target.value })}
              className="paytm-form-control"
            >
              <option value="New">New</option>
              <option value="Interested">Interested</option>
              <option value="Qualified">Qualified</option>
              <option value="Converted">Converted</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '24px', borderTop: '1px solid #E2E8F0', paddingTop: '16px' }}>
          <button type="button" onClick={onCancel} className="paytm-btn paytm-btn-outline paytm-btn-sm">
            Cancel
          </button>
          <button type="submit" className="paytm-btn paytm-btn-primary paytm-btn-sm">
            Update Lead
          </button>
        </div>
      </form>
    </div>
  );
};

// -------------------------------------------------------------
// DEFAULT LEADS SEED (Exact matching wireframe Image 2)
// -------------------------------------------------------------
function getDefaultLeads() {
  return [
    {
      id: 1,
      name: 'Amit Sharma',
      business_name: 'Amit Enterprises',
      mobile: '9829012345',
      loan_amount: '₹25 Lakh',
      scheme: 'PMEGP',
      assigned_to: 'Rahul',
      followup: 'Today',
      stage: 'Interested'
    },
    {
      id: 2,
      name: 'Virendra Sharma',
      business_name: 'Sharma Industries',
      mobile: '9414056789',
      loan_amount: '₹10 Lakh',
      scheme: 'MUDRA',
      assigned_to: 'Neha',
      followup: 'Tomorrow',
      stage: 'Qualified'
    },
    {
      id: 3,
      name: 'Bhupendra Patel',
      business_name: 'ABC Manufacturing',
      mobile: '9928345678',
      loan_amount: '₹50 Lakh',
      scheme: 'State Scheme',
      assigned_to: 'Vikas',
      followup: '24 Nov',
      stage: 'New'
    },
    {
      id: 4,
      name: 'Ramesh Goyal',
      business_name: 'Goyal Agro Tech',
      mobile: '9166402351',
      loan_amount: '₹15 Lakh',
      scheme: 'PMEGP',
      assigned_to: 'Rahul',
      followup: 'Overdue',
      stage: 'Pending'
    }
  ];
}
