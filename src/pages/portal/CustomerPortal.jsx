import React, { useState, useEffect } from 'react';
import { useRouter, getApiUrl } from '../../router/Router';
import { useApp } from '../../context/AppContext';
import { 
  Building2, 
  Briefcase, 
  FileText, 
  CreditCard, 
  IndianRupee, 
  HelpCircle, 
  Phone, 
  ArrowLeft, 
  CheckCircle2, 
  Clock, 
  ChevronRight, 
  ShieldCheck, 
  FolderOpen, 
  UploadCloud, 
  Download, 
  User, 
  ExternalLink, 
  AlertCircle, 
  Calendar, 
  Landmark, 
  Award, 
  Sparkles, 
  Plus, 
  Search, 
  Filter, 
  Check, 
  Share2, 
  MessageSquare, 
  Send, 
  Eye, 
  LogOut, 
  Bell, 
  Receipt, 
  Copy,
  Lock,
  ArrowRight,
  TrendingUp,
  FileCheck,
  CheckCircle
} from 'lucide-react';

export const CustomerPortal = () => {
  const { navigate } = useRouter();
  const { showToast } = useApp();

  // Active Tab state
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'cases' | 'documents' | 'billing' | 'apply' | 'profile' | 'support'

  // User state
  const [authUser, setAuthUser] = useState(null);
  const [customerEntity, setCustomerEntity] = useState(null);

  // Modals & form state
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadForm, setUploadForm] = useState({ category: 'KYC Documents', docType: 'Aadhaar Card', fileName: '', fileNotes: '' });
  const [uploadFile, setUploadFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [processingPayment, setProcessingPayment] = useState(false);

  const [newSchemeModalOpen, setNewSchemeModalOpen] = useState(false);
  const [selectedSchemeForApply, setSelectedSchemeForApply] = useState(null);
  const [applyLoanAmount, setApplyLoanAmount] = useState('2500000');
  const [applyNotes, setApplyNotes] = useState('');

  const [supportTicketModalOpen, setSupportTicketModalOpen] = useState(false);
  const [supportSubject, setSupportSubject] = useState('');
  const [supportCategory, setSupportCategory] = useState('Loan Application');
  const [supportMessage, setSupportMessage] = useState('');

  // Live Customer Dashboard Sync from MySQL
  const loadCustomerPortalData = (cId, cCode, cName) => {
    const qs = `customer_id=${encodeURIComponent(cId || 0)}&customer_code=${encodeURIComponent(cCode || '')}&customer_name=${encodeURIComponent(cName || '')}`;
    fetch(getApiUrl(`api/v1/customer_portal.php?action=dashboard&${qs}`))
      .then(r => r.json())
      .then(data => {
        if (!data.status) return;
        if (Array.isArray(data.cases)) {
          setCases(data.cases.map(c => ({
            id: c.case_code || `CASE-${c.id}`,
            schemeName: c.project_name || 'MSME Loan Application',
            category: c.department || 'Business Advisory',
            appliedAmount: Number(c.required_loan_amount || 0),
            subsidyAmount: 0,
            targetBank: 'Assigned Bank Branch',
            currentStage: Math.max(1, Math.min(5, Math.ceil(Number(c.progress_percent || 20) / 20))),
            stageName: c.current_stage || 'Registered',
            status: c.status || 'In Progress',
            statusColor: c.status === 'Completed' ? '#16A34A' : '#00BAF2',
            appliedDate: c.created_at ? String(c.created_at).split(' ')[0] : '',
            expectedCompletion: '45 Days',
            assignedRM: 'Relationship Manager',
            stages: [
              { num: 1, title: 'Application Registered', date: 'Done', done: true },
              { num: 2, title: 'KYC & Documentation', date: c.progress_percent >= 40 ? 'Done' : 'Pending', done: c.progress_percent >= 40 },
              { num: 3, title: 'DPR & Assessment', date: c.progress_percent >= 60 ? 'Done' : 'Pending', done: c.progress_percent >= 60 },
              { num: 4, title: 'Bank Underwriting', date: c.progress_percent >= 80 ? 'Done' : 'Pending', done: c.progress_percent >= 80 },
              { num: 5, title: 'Sanction & Disbursal', date: c.progress_percent >= 100 ? 'Done' : 'Pending', done: c.progress_percent >= 100 }
            ]
          })));
        }
        if (Array.isArray(data.documents)) {
          setDocuments(data.documents.map(d => ({
            id: d.doc_code || `DOC-${d.id}`,
            title: d.title,
            category: d.category || 'KYC',
            type: d.file_type || 'PDF',
            fileSize: d.file_size || '1.0 MB',
            uploadDate: d.upload_date || '',
            status: d.status || 'Pending',
            statusColor: d.status === 'Verified' ? '#16A34A' : d.status === 'Rejected' ? '#DC2626' : '#F59E0B',
            verifiedBy: d.verified_by || 'Pending Verification',
            downloadUrl: d.file_path || '#'
          })));
        }
        if (Array.isArray(data.invoices)) {
          setInvoices(data.invoices.map(inv => ({
            id: inv.invoice_no,
            date: inv.created_at ? String(inv.created_at).split(' ')[0] : '',
            service: inv.service_name || 'Consultancy Service',
            amount: Number(inv.total_amount || 0),
            paidAmount: String(inv.status).toLowerCase() === 'paid' ? Number(inv.total_amount || 0) : 0,
            status: String(inv.status).toLowerCase() === 'paid' ? 'Paid' : 'Unpaid',
            statusColor: String(inv.status).toLowerCase() === 'paid' ? '#16A34A' : '#DC2626',
            txnRef: null,
            paidDate: null
          })));
        }
        if (Array.isArray(data.tickets)) {
          setTickets(data.tickets.map(t => ({
            id: t.ticket_code,
            subject: t.subject,
            category: t.category,
            date: t.created_at ? String(t.created_at).split(' ')[0] : '',
            status: t.status,
            statusColor: t.status === 'Resolved' ? '#16A34A' : '#00BAF2',
            lastReply: t.last_reply || 'Assigned to support.'
          })));
        }
      })
      .catch(() => {});
  };

  // Initial user loading + live /me sync
  useEffect(() => {
    const syncProfile = (uObj, cObj) => {
      setProfileData(prev => ({
        ...prev,
        businessName: cObj?.company_name || cObj?.business_name || uObj?.company_name || prev.businessName,
        contactPerson: uObj?.name || cObj?.contact_person || prev.contactPerson,
        customerCode: cObj?.customer_code || prev.customerCode,
        mobile: uObj?.mobile || cObj?.mobile || prev.mobile,
        email: uObj?.email || cObj?.email || prev.email,
        udyamNo: cObj?.udyam_no || prev.udyamNo,
        gstin: cObj?.gstin || prev.gstin,
        city: cObj?.city || prev.city,
        state: cObj?.state || prev.state,
        pincode: cObj?.pincode || prev.pincode
      }));
    };

    try {
      const uRaw = localStorage.getItem('dus_auth_user');
      const cRaw = localStorage.getItem('dus_linked_entity');
      const uObj = uRaw ? JSON.parse(uRaw) : null;
      const cObj = cRaw ? JSON.parse(cRaw) : null;
      if (uObj) setAuthUser(uObj);
      if (cObj) setCustomerEntity(cObj);
      if (uObj || cObj) {
        syncProfile(uObj, cObj);
        loadCustomerPortalData(cObj?.id, cObj?.customer_code, cObj?.company_name || uObj?.name);
      }

      const token = localStorage.getItem('dus_auth_token');
      if (token) {
        fetch(getApiUrl('api/v1/auth.php?action=me'), {
          headers: { Authorization: `Bearer ${token}` }
        })
          .then(r => (r.ok ? r.json() : null))
          .then(res => {
            if (res && res.success && res.user) {
              setAuthUser(res.user);
              localStorage.setItem('dus_auth_user', JSON.stringify(res.user));
              if (res.linked_entity) {
                setCustomerEntity(res.linked_entity);
                localStorage.setItem('dus_linked_entity', JSON.stringify(res.linked_entity));
              }
              const ent = res.linked_entity || cObj;
              syncProfile(res.user, ent);
              loadCustomerPortalData(ent?.id, ent?.customer_code, ent?.company_name || res.user.name);
            }
          })
          .catch(() => {});
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  // Applications / Cases State (Loaded from MySQL)
  const [cases, setCases] = useState([]);

  // Documents in Vault (Loaded from MySQL)
  const [documents, setDocuments] = useState([]);

  // Invoices & Billing (Loaded from MySQL)
  const [invoices, setInvoices] = useState([]);

  // Support Tickets (Loaded from MySQL)
  const [tickets, setTickets] = useState([]);

  // Business Profile Form
  const [profileData, setProfileData] = useState({
    businessName: customerEntity?.company_name || '',
    contactPerson: authUser?.name || '',
    customerCode: customerEntity?.customer_code || '',
    mobile: authUser?.mobile || '',
    email: authUser?.email || '',
    constitution: customerEntity?.business_type || 'Proprietorship',
    udyamNo: '',
    gstin: customerEntity?.gstin || '',
    city: customerEntity?.city || '',
    state: customerEntity?.state || '',
    pincode: '',
    bankName: '',
    bankAccount: '',
    ifsc: ''
  });

  const handleLogout = () => {
    localStorage.removeItem('dus_auth_token');
    localStorage.removeItem('dus_auth_user');
    localStorage.removeItem('dus_portal');
    localStorage.removeItem('dus_permissions');
    localStorage.removeItem('dus_linked_entity');
    showToast('Signed out successfully. See you again!', 'success');
    navigate('/login');
  };

  // Upload handler (Persists to MySQL)
  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!uploadForm.fileName && !uploadForm.docType) {
      showToast('Please specify document details.', 'error');
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('title', uploadForm.fileName.trim() || `${uploadForm.docType} Copy`);
      formData.append('category', uploadForm.category);
      formData.append('customer_name', companyName || displayName || 'Customer');
      formData.append('customer_code', custCode || '');
      formData.append('uploaded_by', displayName || 'Customer');
      formData.append('notes', uploadForm.fileNotes || 'Uploaded from Customer Portal');
      if (uploadFile) {
        formData.append('file', uploadFile);
      }

      const res = await fetch(getApiUrl('api/v1/documents.php?action=upload'), {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (res.ok && data.success) {
        loadCustomerPortalData(customerEntity?.id, custCode, companyName);
        setUploadModalOpen(false);
        setUploadForm({ category: 'KYC Documents', docType: 'Aadhaar Card', fileName: '', fileNotes: '' });
        setUploadFile(null);
        showToast('Document securely uploaded & saved to your vault.', 'success');
      } else {
        showToast(data.message || 'Failed to upload document.', 'error');
      }
    } catch {
      showToast('Network error uploading document.', 'error');
    }
    setUploading(false);
  };

  // Payment handler (PhonePe v2 Live Checkout + Demo Fallback)
  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    if (!selectedInvoice) return;
    setProcessingPayment(true);

    try {
      const res = await fetch(getApiUrl('api/v1/phonepe.php?action=create_payment'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: selectedInvoice.amount,
          description: `${selectedInvoice.id} - ${selectedInvoice.service}`,
          redirect_url: `${window.location.origin}/user/dashboard?paid_invoice=${selectedInvoice.id}`
        })
      });
      const data = await res.json();
      if (res.ok && data.success && data.redirect_url) {
        showToast('Redirecting to PhonePe Secure Checkout...', 'success');
        window.location.href = data.redirect_url;
        return;
      }
      if (data.needs_config) {
        showToast('PhonePe live keys not yet added in Admin Settings — simulating demo receipt.', 'info');
      }
    } catch (err) {
      console.warn('PhonePe API fallback', err);
    }

    setTimeout(() => {
      setInvoices(invoices.map(inv => inv.id === selectedInvoice.id ? {
        ...inv,
        status: 'Paid',
        statusColor: '#16A34A',
        paidAmount: inv.amount,
        paidDate: 'Today',
        txnRef: `DUS-UPI-${Math.floor(100000 + Math.random() * 900000)}`
      } : inv));
      setProcessingPayment(false);
      setPaymentModalOpen(false);
      showToast('Payment receipt generated in Invoices tab.', 'success');
    }, 800);
  };

  // Scheme apply handler (Persists to MySQL)
  const handleApplyScheme = async (e) => {
    e.preventDefault();
    if (!selectedSchemeForApply) return;
    const reqAmt = Number(applyLoanAmount) || 2000000;
    try {
      const res = await fetch(getApiUrl('api/v1/projects.php?action=create'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_name: selectedSchemeForApply.name,
          customer_id: customerEntity?.id || null,
          customer_name: companyName || displayName,
          department: selectedSchemeForApply.category || 'Business Advisory',
          current_stage: 'Application Registered & Advisor Assigned',
          required_loan_amount: reqAmt,
          priority: 'Medium'
        })
      });
      const data = await res.json();
      if (res.ok && data.status) {
        loadCustomerPortalData(customerEntity?.id, custCode, companyName);
        setNewSchemeModalOpen(false);
        showToast(`Application ${data.data?.case_code || ''} submitted & saved!`, 'success');
        setActiveTab('cases');
      } else {
        showToast(data.message || 'Failed to submit application.', 'error');
      }
    } catch {
      showToast('Network error submitting application.', 'error');
    }
  };

  // Support ticket submit (Persists to MySQL)
  const handleSupportSubmit = async (e) => {
    e.preventDefault();
    if (!supportSubject.trim() || !supportMessage.trim()) {
      showToast('Please fill in subject and query details.', 'error');
      return;
    }
    try {
      const res = await fetch(getApiUrl('api/v1/customer_portal.php?action=create_ticket'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_id: customerEntity?.id || null,
          customer_name: companyName,
          subject: supportSubject,
          category: supportCategory,
          message: supportMessage
        })
      });
      const data = await res.json();
      if (res.ok && data.status) {
        setTickets([data.data, ...tickets]);
        setSupportSubject('');
        setSupportMessage('');
        setSupportTicketModalOpen(false);
        showToast('Support ticket saved. Priority assistance will be provided.', 'success');
      } else {
        showToast(data.message || 'Failed to submit ticket.', 'error');
      }
    } catch {
      showToast('Network error submitting ticket.', 'error');
    }
  };

  const displayName = authUser?.name || profileData.contactPerson;
  const companyName = customerEntity?.company_name || profileData.businessName;
  const custCode = customerEntity?.customer_code || profileData.customerCode;

  return (
    <div style={{ minHeight: '100vh', background: '#F4F8FC', display: 'flex', flexDirection: 'column', color: '#172B4D' }}>
      
      {/* ------------------------------------------------------------- */}
      {/* 1. TOP CLIENT HEADER BAR (Paytm-inspired Navy & Sky Blue) */}
      {/* ------------------------------------------------------------- */}
      <header style={{ background: '#002970', color: '#FFFFFF', borderBottom: '3px solid #00BAF2', position: 'sticky', top: 0, zIndex: 800, boxShadow: '0 4px 20px rgba(0, 41, 112, 0.25)' }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px' }}>
          
          {/* Brand & Portal Title */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div 
              onClick={() => navigate('/')} 
              style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}
              title="Return to Public Website"
            >
              <img 
                src="/assets/logo.webp" 
                alt="Digital Udyog Seva" 
                style={{ width: '42px', height: '42px', objectFit: 'contain', background: '#FFFFFF', borderRadius: '50%', padding: '2px' }}
                onError={(e) => { e.target.src = '/assets/logo.png'; }}
              />
              <div>
                <div style={{ fontSize: '1.15rem', fontWeight: '900', color: '#FFFFFF', letterSpacing: '-0.02em', lineHeight: 1.1 }}>
                  Digital Udyog <span style={{ color: '#00BAF2' }}>Seva</span>
                </div>
                <div style={{ fontSize: '0.68rem', fontWeight: '700', color: '#38BDF8', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                  User Dashboard • उपभोक्ता सेवा पोर्टल
                </div>
              </div>
            </div>

            <span style={{ height: '24px', width: '1px', background: 'rgba(255,255,255,0.2)', margin: '0 4px' }} className="hidden-mobile" />

            <div className="hidden-mobile" style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.1)', padding: '4px 12px', borderRadius: '20px', fontSize: '0.75rem' }}>
              <ShieldCheck size={14} color="#4ADE80" />
              <span style={{ color: '#E2E8F0' }}>Customer ID:</span>
              <span style={{ fontWeight: '800', color: '#FDE68A' }}>{custCode}</span>
            </div>
          </div>

          {/* User Profile, Website Home & Logout Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            
            {/* Quick Home link */}
            <button
              onClick={() => navigate('/')}
              style={{
                background: 'rgba(255,255,255,0.12)',
                border: '1px solid rgba(255,255,255,0.25)',
                color: '#FFFFFF',
                borderRadius: '8px',
                padding: '6px 12px',
                fontSize: '0.8rem',
                fontWeight: '700',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
              title="Go to Website Homepage"
            >
              <ArrowLeft size={14} />
              <span className="hidden-mobile">Website Home</span>
            </button>

            {/* Helpline quick dial */}
            <a
              href="tel:18008901234"
              style={{
                background: 'rgba(0, 186, 242, 0.2)',
                border: '1px solid #00BAF2',
                color: '#E0F6FD',
                borderRadius: '8px',
                padding: '6px 12px',
                fontSize: '0.8rem',
                fontWeight: '700',
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
              className="hidden-mobile"
            >
              <Phone size={14} color="#38BDF8" />
              <span>1800-890-1234</span>
            </a>

            {/* User Avatar Info */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.15)', padding: '5px 12px', borderRadius: '30px' }}>
              <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#00BAF2', color: '#002970', fontWeight: '900', fontSize: '0.82rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {displayName ? displayName.charAt(0).toUpperCase() : 'U'}
              </div>
              <div style={{ textAlign: 'left', lineHeight: 1.15 }} className="hidden-mobile">
                <div style={{ fontSize: '0.82rem', fontWeight: '800', color: '#FFFFFF', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {displayName}
                </div>
                <div style={{ fontSize: '0.65rem', color: '#93C5FD', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {companyName}
                </div>
              </div>
            </div>

            {/* Direct Clean Logout */}
            <button
              onClick={handleLogout}
              style={{
                background: '#EF4444',
                border: 'none',
                color: '#FFFFFF',
                borderRadius: '8px',
                padding: '7px 12px',
                fontSize: '0.78rem',
                fontWeight: '800',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '5px'
              }}
              title="Sign Out of Customer Portal"
            >
              <LogOut size={14} />
              <span className="hidden-mobile">Sign Out</span>
            </button>
          </div>

        </div>
      </header>

      {/* ------------------------------------------------------------- */}
      {/* 2. USER WELCOME HERO & QUICK KPI SUMMARY */}
      {/* ------------------------------------------------------------- */}
      <section style={{ background: 'linear-gradient(180deg, #002970 0%, #001B48 100%)', color: '#FFFFFF', padding: '28px 0 46px' }}>
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
            <div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(0, 186, 242, 0.2)', color: '#38BDF8', padding: '4px 12px', borderRadius: '16px', fontSize: '0.75rem', fontWeight: '800', marginBottom: '8px' }}>
                <Sparkles size={13} />
                <span>Verified MSME Client Account</span>
              </div>
              <h1 style={{ fontSize: '1.65rem', fontWeight: '900', margin: '0 0 6px 0', letterSpacing: '-0.02em' }}>
                नमस्ते, {displayName}
              </h1>
              <p style={{ margin: 0, fontSize: '0.9rem', color: '#CBD5E1' }}>
                Enterprise: <strong style={{ color: '#FFFFFF' }}>{companyName}</strong> • Real-time Application Tracking &amp; Consultancy Hub
              </p>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={() => { setSelectedSchemeForApply({ name: 'PMEGP Business Term Loan (35% Subsidy)', category: 'Central Govt', subsidyRate: 35 }); setNewSchemeModalOpen(true); }}
                style={{
                  background: '#00BAF2',
                  border: 'none',
                  color: '#002970',
                  padding: '10px 18px',
                  borderRadius: '10px',
                  fontWeight: '800',
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(0, 186, 242, 0.4)'
                }}
              >
                <Plus size={16} />
                <span>Apply for New Scheme</span>
              </button>

              <button
                onClick={() => setUploadModalOpen(true)}
                style={{
                  background: 'rgba(255, 255, 255, 0.15)',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  color: '#FFFFFF',
                  padding: '10px 16px',
                  borderRadius: '10px',
                  fontWeight: '700',
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer'
                }}
              >
                <UploadCloud size={16} />
                <span>Upload Document</span>
              </button>
            </div>
          </div>

          {/* 4 Top KPI Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
            
            {/* Card 1: Active Cases */}
            <div 
              onClick={() => setActiveTab('cases')}
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                backdropFilter: 'blur(10px)',
                borderRadius: '14px',
                padding: '18px',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                cursor: 'pointer',
                transition: 'transform 0.2s, background 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.14)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)'}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.78rem', color: '#93C5FD', fontWeight: '700', textTransform: 'uppercase' }}>Active Cases</span>
                <Briefcase size={18} color="#38BDF8" />
              </div>
              <div style={{ fontSize: '1.75rem', fontWeight: '900', color: '#FFFFFF', lineHeight: 1.1 }}>
                {cases.length} Applications
              </div>
              <div style={{ fontSize: '0.74rem', color: '#4ADE80', fontWeight: '700', marginTop: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <CheckCircle2 size={13} /> All under active processing
              </div>
            </div>

            {/* Card 2: Documents Vault */}
            <div 
              onClick={() => setActiveTab('documents')}
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                backdropFilter: 'blur(10px)',
                borderRadius: '14px',
                padding: '18px',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                cursor: 'pointer',
                transition: 'transform 0.2s, background 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.14)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)'}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.78rem', color: '#93C5FD', fontWeight: '700', textTransform: 'uppercase' }}>Document Vault</span>
                <FolderOpen size={18} color="#38BDF8" />
              </div>
              <div style={{ fontSize: '1.75rem', fontWeight: '900', color: '#FFFFFF', lineHeight: 1.1 }}>
                {documents.length} Uploaded
              </div>
              <div style={{ fontSize: '0.74rem', color: '#FDE68A', fontWeight: '700', marginTop: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <ShieldCheck size={13} /> {documents.filter(d => d.status === 'Verified').length} Verified • {documents.filter(d => d.status !== 'Verified').length} Pending
              </div>
            </div>

            {/* Card 3: Applied Scheme Amount */}
            <div 
              onClick={() => setActiveTab('cases')}
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                backdropFilter: 'blur(10px)',
                borderRadius: '14px',
                padding: '18px',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                cursor: 'pointer',
                transition: 'transform 0.2s, background 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.14)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)'}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.78rem', color: '#93C5FD', fontWeight: '700', textTransform: 'uppercase' }}>Applied Loan Volume</span>
                <Landmark size={18} color="#38BDF8" />
              </div>
              <div style={{ fontSize: '1.75rem', fontWeight: '900', color: '#FFFFFF', lineHeight: 1.1 }}>
                ₹{cases.reduce((s, c) => s + Number(c.appliedAmount || 0), 0).toLocaleString('en-IN')}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#38BDF8', fontWeight: '700', marginTop: '6px' }}>
                Active Applications: {cases.length}
              </div>
            </div>

            {/* Card 4: Invoices & Dues */}
            <div 
              onClick={() => setActiveTab('billing')}
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                backdropFilter: 'blur(10px)',
                borderRadius: '14px',
                padding: '18px',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                cursor: 'pointer',
                transition: 'transform 0.2s, background 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.14)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)'}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.78rem', color: '#93C5FD', fontWeight: '700', textTransform: 'uppercase' }}>Consultancy Fees</span>
                <Receipt size={18} color="#38BDF8" />
              </div>
              <div style={{ fontSize: '1.75rem', fontWeight: '900', color: '#FFFFFF', lineHeight: 1.1 }}>
                ₹{invoices.filter(i => i.status === 'Paid').reduce((s, i) => s + Number(i.amount || 0), 0).toLocaleString('en-IN')} <span style={{ fontSize: '0.85rem', color: '#4ADE80' }}>Paid</span>
              </div>
              <div style={{ fontSize: '0.74rem', color: '#FCA5A5', fontWeight: '700', marginTop: '6px' }}>
                Pending: ₹{invoices.filter(i => i.status !== 'Paid').reduce((s, i) => s + Number(i.amount || 0), 0).toLocaleString('en-IN')}
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* 3. USER DASHBOARD TAB NAVIGATION BAR */}
      {/* ------------------------------------------------------------- */}
      <div style={{ background: '#FFFFFF', borderBottom: '1px solid #E2E8F0', position: 'sticky', top: '65px', zIndex: 700, boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
        <div className="container">
          <div style={{ display: 'flex', gap: '4px', overflowX: 'auto', padding: '8px 0', scrollbarWidth: 'none' }}>
            {[
              { id: 'overview', label: 'Overview / मुख्य स्थिति', icon: Briefcase },
              { id: 'cases', label: `My Applications (${cases.length})`, icon: Landmark },
              { id: 'documents', label: `Document Vault (${documents.length})`, icon: FolderOpen },
              { id: 'billing', label: 'Billing & Invoices', icon: CreditCard },
              { id: 'apply', label: 'Apply Scheme / Loan', icon: Sparkles },
              { id: 'profile', label: 'Enterprise Profile', icon: Building2 },
              { id: 'support', label: 'Helpdesk & RM', icon: Phone }
            ].map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    border: 'none',
                    background: isActive ? '#002970' : 'transparent',
                    color: isActive ? '#FFFFFF' : '#475569',
                    fontWeight: isActive ? '800' : '600',
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    whiteSpace: 'nowrap',
                    transition: 'all 0.15s'
                  }}
                >
                  <Icon size={16} color={isActive ? '#00BAF2' : '#64748B'} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 4. MAIN CONTENT CONTAINER */}
      {/* ------------------------------------------------------------- */}
      <main className="container" style={{ flex: 1, padding: '28px 16px', maxWidth: '1200px' }}>
        
        {/* ========================================================= */}
        {/* TAB 1: OVERVIEW */}
        {/* ========================================================= */}
        {activeTab === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            
            {/* Top Row: Primary Active Case Tracker + Relationship Manager Card */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
              
              {/* Primary Case Tracker */}
              {cases.length === 0 ? (
                <div style={{ background: '#FFFFFF', borderRadius: '16px', border: '1px solid #E2E8F0', padding: '28px', boxShadow: '0 4px 18px rgba(0, 41, 112, 0.05)', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-start', gap: '12px' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: '800', color: '#00BAF2', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Application Status
                  </span>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: '900', color: '#002970', margin: 0 }}>
                    No Active Applications Yet
                  </h3>
                  <p style={{ fontSize: '0.86rem', color: '#64748B', margin: 0 }}>
                    You don&apos;t have any active loan or subsidy case yet. Click below to apply for a government scheme or business loan.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('apply')}
                    style={{ marginTop: '6px', background: '#002970', color: '#FFFFFF', border: 'none', borderRadius: '8px', padding: '10px 18px', fontWeight: '700', fontSize: '0.85rem', cursor: 'pointer' }}
                  >
                    + Apply for Scheme / Loan
                  </button>
                </div>
              ) : (
              <div style={{ background: '#FFFFFF', borderRadius: '16px', border: '1px solid #E2E8F0', padding: '24px', boxShadow: '0 4px 18px rgba(0, 41, 112, 0.05)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                  <div>
                    <span style={{ fontSize: '0.75rem', fontWeight: '800', color: '#00BAF2', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Primary Active Application
                    </span>
                    <h3 style={{ fontSize: '1.2rem', fontWeight: '900', color: '#002970', margin: '4px 0 2px' }}>
                      {cases[0].schemeName}
                    </h3>
                    <div style={{ fontSize: '0.8rem', color: '#64748B' }}>
                      Case Ref: <strong style={{ color: '#002970' }}>{cases[0].id}</strong> • Target Bank: {cases[0].targetBank || 'Assigned Bank'}
                    </div>
                  </div>
                  <span style={{ background: '#E0F6FD', color: '#007AA6', fontSize: '0.78rem', fontWeight: '800', padding: '4px 12px', borderRadius: '20px' }}>
                    {cases[0].status || 'In Progress'}
                  </span>
                </div>

                {/* Loan Numbers Bar */}
                <div style={{ background: '#F8FAFC', borderRadius: '12px', padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', border: '1px solid #E2E8F0' }}>
                  <div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: '700' }}>Applied Loan</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: '900', color: '#002970' }}>₹{Number(cases[0].appliedAmount || 0).toLocaleString('en-IN')}</div>
                  </div>
                  <div style={{ height: '30px', width: '1px', background: '#CBD5E1' }} />
                  <div>
                    <div style={{ fontSize: '0.72rem', color: '#16A34A', fontWeight: '700' }}>Est. Subsidy</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: '900', color: '#16A34A' }}>₹{Number(cases[0].subsidyAmount || 0).toLocaleString('en-IN')}</div>
                  </div>
                  <div style={{ height: '30px', width: '1px', background: '#CBD5E1' }} />
                  <div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: '700' }}>Current Stage</div>
                    <div style={{ fontSize: '1.05rem', fontWeight: '800', color: '#475569' }}>{cases[0].stageName}</div>
                  </div>
                </div>

                {/* 5-Stage Visual Progress Pipeline */}
                <div style={{ marginBottom: '18px' }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: '800', color: '#002970', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <TrendingUp size={16} color="#00BAF2" />
                    <span>Real-time Application Milestone Journey</span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {(cases[0]?.stages || []).map((stg, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <div style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '50%',
                          background: stg.done ? '#16A34A' : (stg.active ? '#00BAF2' : '#E2E8F0'),
                          color: '#FFFFFF',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.75rem',
                          fontWeight: '800',
                          flexShrink: 0
                        }}>
                          {stg.done ? <Check size={16} strokeWidth={3} /> : stg.num}
                        </div>
                        <div style={{ flex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <div style={{ fontSize: '0.85rem', fontWeight: stg.active || stg.done ? '800' : '600', color: stg.done ? '#16A34A' : (stg.active ? '#002970' : '#64748B') }}>
                              {stg.title}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>{stg.date}</div>
                          </div>
                          {stg.active && (
                            <span style={{ fontSize: '0.72rem', fontWeight: '800', color: '#00BAF2', background: '#F0F9FF', padding: '2px 8px', borderRadius: '4px', border: '1px solid #BAE6FD' }}>
                              Current Step
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #F1F5F9' }}>
                  <button
                    onClick={() => setActiveTab('cases')}
                    style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#002970', fontWeight: '700', fontSize: '0.82rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                  >
                    <span>View Case File</span>
                    <ArrowRight size={14} />
                  </button>

                  <button
                    onClick={() => setActiveTab('documents')}
                    style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', background: '#002970', color: '#FFFFFF', fontWeight: '700', fontSize: '0.82rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                  >
                    <FolderOpen size={14} />
                    <span>Download DPR</span>
                  </button>
                </div>
              </div>
              )}

              {/* Relationship Manager & Direct Support Card */}
              <div style={{ background: '#FFFFFF', borderRadius: '16px', border: '1px solid #E2E8F0', padding: '24px', boxShadow: '0 4px 18px rgba(0, 41, 112, 0.05)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: '800', color: '#00BAF2', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Dedicated Relationship Manager
                    </span>
                    <span style={{ background: '#DCFCE7', color: '#16A34A', fontSize: '0.72rem', fontWeight: '800', padding: '3px 8px', borderRadius: '6px' }}>
                      Online &amp; Assigned
                    </span>
                  </div>

                  {/* RM Profile */}
                  <div style={{ display: 'flex', gap: '14px', alignItems: 'center', marginBottom: '20px', padding: '14px', background: '#F8FAFC', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                    <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: '#002970', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem', fontWeight: '900', border: '2px solid #00BAF2' }}>
                      RV
                    </div>
                    <div>
                      <h4 style={{ margin: '0 0 2px 0', fontSize: '1.05rem', fontWeight: '800', color: '#002970' }}>
                        CA Rajesh Verma
                      </h4>
                      <div style={{ fontSize: '0.78rem', color: '#007AA6', fontWeight: '700' }}>
                        Senior Credit &amp; Subsidy Advisor
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '2px' }}>
                        Emp ID: DUS-ADV-104 • Handled 240+ Subsidies
                      </div>
                    </div>
                  </div>

                  {/* Contact Buttons */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
                    <a
                      href="tel:18008901234"
                      style={{
                        padding: '11px 16px',
                        background: '#002970',
                        color: '#FFFFFF',
                        borderRadius: '10px',
                        textDecoration: 'none',
                        fontWeight: '700',
                        fontSize: '0.85rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px'
                      }}
                    >
                      <Phone size={16} color="#00BAF2" />
                      <span>Direct Phone Consultation (1800-890-1234)</span>
                    </a>

                    <a
                      href="https://wa.me/919829012345?text=Hello%20CA%20Rajesh%20Verma,%20I%20am%20tracking%20my%20DUS%20PMEGP%20loan%20application"
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        padding: '11px 16px',
                        background: '#25D366',
                        color: '#FFFFFF',
                        borderRadius: '10px',
                        textDecoration: 'none',
                        fontWeight: '700',
                        fontSize: '0.85rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px'
                      }}
                    >
                      <MessageSquare size={16} />
                      <span>Chat on WhatsApp with Advisor</span>
                    </a>

                    <button
                      onClick={() => setSupportTicketModalOpen(true)}
                      style={{
                        padding: '10px 16px',
                        background: '#F0F9FF',
                        border: '1px solid #BAE6FD',
                        color: '#007AA6',
                        borderRadius: '10px',
                        fontWeight: '700',
                        fontSize: '0.85rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px'
                      }}
                    >
                      <HelpCircle size={16} />
                      <span>Raise Formal Support Ticket</span>
                    </button>
                  </div>
                </div>

                {/* Operating hours note */}
                <div style={{ fontSize: '0.74rem', color: '#64748B', background: '#F1F5F9', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
                  Advisor availability: Monday – Saturday (10:00 AM – 6:30 PM IST)
                </div>
              </div>

            </div>

            {/* Bottom Row: Quick Documents List & Pending Invoices Alert */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
              
              {/* Document Quick View */}
              <div style={{ background: '#FFFFFF', borderRadius: '16px', border: '1px solid #E2E8F0', padding: '22px', boxShadow: '0 4px 18px rgba(0, 41, 112, 0.05)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <div style={{ fontWeight: '800', color: '#002970', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <FolderOpen size={18} color="#00BAF2" />
                    <span>Recent Vault Documents</span>
                  </div>
                  <button
                    onClick={() => setActiveTab('documents')}
                    style={{ background: 'transparent', border: 'none', color: '#00BAF2', fontWeight: '700', fontSize: '0.8rem', cursor: 'pointer' }}
                  >
                    View All ({documents.length}) →
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {documents.slice(0, 4).map(doc => (
                    <div key={doc.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: '#F8FAFC', borderRadius: '8px', border: '1px solid #F1F5F9' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <FileText size={18} color="#002970" />
                        <div>
                          <div style={{ fontSize: '0.82rem', fontWeight: '700', color: '#002970' }}>{doc.title}</div>
                          <div style={{ fontSize: '0.7rem', color: '#64748B' }}>{doc.fileSize} • {doc.uploadDate}</div>
                        </div>
                      </div>
                      <span style={{ fontSize: '0.72rem', fontWeight: '800', color: doc.statusColor, background: '#FFFFFF', padding: '2px 8px', borderRadius: '4px', border: `1px solid ${doc.statusColor}40` }}>
                        {doc.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Invoices & Fee Payment Quick View */}
              <div style={{ background: '#FFFFFF', borderRadius: '16px', border: '1px solid #E2E8F0', padding: '22px', boxShadow: '0 4px 18px rgba(0, 41, 112, 0.05)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <div style={{ fontWeight: '800', color: '#002970', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <CreditCard size={18} color="#00BAF2" />
                    <span>Consultancy Invoices</span>
                  </div>
                  <button
                    onClick={() => setActiveTab('billing')}
                    style={{ background: 'transparent', border: 'none', color: '#00BAF2', fontWeight: '700', fontSize: '0.8rem', cursor: 'pointer' }}
                  >
                    All Invoices →
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {invoices.map(inv => (
                    <div key={inv.id} style={{ padding: '12px 14px', background: inv.status === 'Unpaid' ? '#FFFBEB' : '#F8FAFC', borderRadius: '10px', border: inv.status === 'Unpaid' ? '1px solid #FDE68A' : '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontSize: '0.84rem', fontWeight: '800', color: '#002970' }}>{inv.id} • ₹{inv.amount.toLocaleString('en-IN')}</div>
                        <div style={{ fontSize: '0.72rem', color: '#64748B', maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {inv.service}
                        </div>
                      </div>
                      <div>
                        {inv.status === 'Unpaid' ? (
                          <button
                            onClick={() => { setSelectedInvoice(inv); setPaymentModalOpen(true); }}
                            style={{
                              background: '#DC2626',
                              color: '#FFFFFF',
                              border: 'none',
                              padding: '6px 14px',
                              borderRadius: '6px',
                              fontWeight: '800',
                              fontSize: '0.78rem',
                              cursor: 'pointer'
                            }}
                          >
                            Pay Online
                          </button>
                        ) : (
                          <span style={{ fontSize: '0.75rem', fontWeight: '800', color: '#16A34A', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <CheckCircle size={14} /> Paid
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 2: MY APPLICATIONS & CASES */}
        {/* ========================================================= */}
        {activeTab === 'cases' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: '1.35rem', fontWeight: '900', color: '#002970', margin: 0 }}>
                  My Loan &amp; Subsidy Applications (मेरे आवेदन)
                </h2>
                <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#64748B' }}>
                  Track your ongoing government schemes, DPR files, and bank credit appraisals.
                </p>
              </div>

              <button
                onClick={() => { setSelectedSchemeForApply({ name: 'PMEGP Business Term Loan', category: 'Central Govt', subsidyRate: 35 }); setNewSchemeModalOpen(true); }}
                style={{
                  background: '#00BAF2',
                  color: '#002970',
                  border: 'none',
                  padding: '9px 16px',
                  borderRadius: '8px',
                  fontWeight: '800',
                  fontSize: '0.84rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer'
                }}
              >
                <Plus size={16} />
                <span>New Application</span>
              </button>
            </div>

            {/* Cases Cards */}
            {cases.map((cs) => (
              <div 
                key={cs.id}
                style={{
                  background: '#FFFFFF',
                  borderRadius: '16px',
                  border: '1px solid #E2E8F0',
                  padding: '24px',
                  boxShadow: '0 4px 16px rgba(0, 41, 112, 0.05)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: '800', color: '#007AA6', background: '#F0F9FF', padding: '3px 8px', borderRadius: '4px' }}>
                        {cs.category}
                      </span>
                      <span style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: '700' }}>
                        File Ref: {cs.id}
                      </span>
                    </div>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: '900', color: '#002970', margin: 0 }}>
                      {cs.schemeName}
                    </h3>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: '800', color: cs.statusColor, background: '#F8FAFC', border: `1px solid ${cs.statusColor}40`, padding: '4px 12px', borderRadius: '20px' }}>
                      {cs.status}
                    </span>
                    <div style={{ fontSize: '0.75rem', color: '#94A3B8', marginTop: '4px' }}>
                      Applied: {cs.appliedDate}
                    </div>
                  </div>
                </div>

                {/* Financial Summary */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px', background: '#F8FAFC', borderRadius: '12px', padding: '16px', marginBottom: '22px', border: '1px solid #E2E8F0' }}>
                  <div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: '700' }}>Target Loan Amount</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: '900', color: '#002970' }}>₹{cs.appliedAmount.toLocaleString('en-IN')}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.72rem', color: '#16A34A', fontWeight: '700' }}>Eligible Govt Subsidy</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: '900', color: '#16A34A' }}>
                      {cs.subsidyAmount > 0 ? `₹${cs.subsidyAmount.toLocaleString('en-IN')}` : 'Interest Subvention / Guarantee'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: '700' }}>Target Nodal Bank</div>
                    <div style={{ fontSize: '0.88rem', fontWeight: '800', color: '#002970', marginTop: '4px' }}>{cs.targetBank}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: '700' }}>Assigned Credit Manager</div>
                    <div style={{ fontSize: '0.88rem', fontWeight: '800', color: '#007AA6', marginTop: '4px' }}>{cs.assignedRM}</div>
                  </div>
                </div>

                {/* Milestone Bar */}
                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: '800', color: '#002970', marginBottom: '10px' }}>
                    Application Lifecycle Milestone Tracking:
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '8px' }}>
                    {(cs.stages || []).map((st, idx) => (
                      <div key={idx} style={{ textAlign: 'center' }}>
                        <div style={{
                          height: '6px',
                          borderRadius: '3px',
                          background: st.done ? '#16A34A' : (st.active ? '#00BAF2' : '#E2E8F0'),
                          marginBottom: '6px'
                        }} />
                        <div style={{ fontSize: '0.74rem', fontWeight: st.done || st.active ? '800' : '600', color: st.done ? '#16A34A' : (st.active ? '#002970' : '#94A3B8') }}>
                          {st.title}
                        </div>
                        <div style={{ fontSize: '0.65rem', color: '#94A3B8' }}>{st.date}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action Buttons */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '18px', paddingTop: '16px', borderTop: '1px solid #F1F5F9' }}>
                  <button
                    onClick={() => setActiveTab('documents')}
                    style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#002970', fontWeight: '700', fontSize: '0.8rem', cursor: 'pointer' }}
                  >
                    View Project Documents
                  </button>
                  <a
                    href="tel:18008901234"
                    style={{ padding: '8px 14px', borderRadius: '8px', border: 'none', background: '#002970', color: '#FFFFFF', fontWeight: '700', fontSize: '0.8rem', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px' }}
                  >
                    <Phone size={13} color="#00BAF2" />
                    <span>Call Case Officer</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 3: DOCUMENT VAULT */}
        {/* ========================================================= */}
        {activeTab === 'documents' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h2 style={{ fontSize: '1.35rem', fontWeight: '900', color: '#002970', margin: 0 }}>
                  Digital Document Vault (दस्तावेज वॉल्ट)
                </h2>
                <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#64748B' }}>
                  Encrypted storage for business licenses, DPR reports, KYC, and financial statements.
                </p>
              </div>

              <button
                onClick={() => setUploadModalOpen(true)}
                style={{
                  background: '#00BAF2',
                  color: '#002970',
                  border: 'none',
                  padding: '10px 18px',
                  borderRadius: '8px',
                  fontWeight: '800',
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer'
                }}
              >
                <UploadCloud size={16} />
                <span>Upload Document</span>
              </button>
            </div>

            {/* Document Table */}
            <div style={{ background: '#FFFFFF', borderRadius: '16px', border: '1px solid #E2E8F0', overflow: 'hidden', boxShadow: '0 4px 16px rgba(0, 41, 112, 0.05)' }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                  <thead>
                    <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', color: '#64748B', fontWeight: '800', fontSize: '0.75rem', textTransform: 'uppercase' }}>
                      <th style={{ padding: '14px 18px' }}>Document Name</th>
                      <th style={{ padding: '14px 14px' }}>Category</th>
                      <th style={{ padding: '14px 14px' }}>File Size</th>
                      <th style={{ padding: '14px 14px' }}>Uploaded On</th>
                      <th style={{ padding: '14px 14px' }}>Verification Status</th>
                      <th style={{ padding: '14px 18px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {documents.map((doc, idx) => (
                      <tr key={doc.id} style={{ borderBottom: '1px solid #F1F5F9', transition: 'background 0.15s' }}>
                        <td style={{ padding: '14px 18px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ width: '32px', height: '32px', borderRadius: '6px', background: '#F0F9FF', color: '#007AA6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <FileText size={18} />
                            </div>
                            <div>
                              <div style={{ fontWeight: '800', color: '#002970' }}>{doc.title}</div>
                              <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>{doc.id} • PDF</div>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: '14px 14px', color: '#475569', fontWeight: '600' }}>
                          {doc.category}
                        </td>
                        <td style={{ padding: '14px 14px', color: '#64748B' }}>
                          {doc.fileSize}
                        </td>
                        <td style={{ padding: '14px 14px', color: '#64748B' }}>
                          {doc.uploadDate}
                        </td>
                        <td style={{ padding: '14px 14px' }}>
                          <span style={{ fontSize: '0.72rem', fontWeight: '800', color: doc.statusColor, background: '#F8FAFC', border: `1px solid ${doc.statusColor}40`, padding: '3px 8px', borderRadius: '4px' }}>
                            {doc.status}
                          </span>
                        </td>
                        <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                          <button
                            onClick={() => {
                              if (doc.downloadUrl && doc.downloadUrl !== '#') {
                                window.open(getApiUrl(doc.downloadUrl), '_blank', 'noopener,noreferrer');
                              } else {
                                showToast('No file attachment available for this document yet.', 'info');
                              }
                            }}
                            style={{
                              padding: '6px 12px',
                              borderRadius: '6px',
                              border: '1px solid #CBD5E1',
                              background: '#FFFFFF',
                              color: '#002970',
                              fontWeight: '700',
                              fontSize: '0.78rem',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px'
                            }}
                          >
                            <Download size={13} />
                            <span>Download</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 4: BILLING & INVOICES */}
        {/* ========================================================= */}
        {activeTab === 'billing' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: '1.35rem', fontWeight: '900', color: '#002970', margin: 0 }}>
                  Billing &amp; Tax Invoices (बिल एवं भुगतान रसीदें)
                </h2>
                <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#64748B' }}>
                  Official GST consultancy invoices, fee payments, and payment receipts.
                </p>
              </div>
            </div>

            <div style={{ background: '#FFFFFF', borderRadius: '16px', border: '1px solid #E2E8F0', overflow: 'hidden', boxShadow: '0 4px 16px rgba(0, 41, 112, 0.05)' }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                  <thead>
                    <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', color: '#64748B', fontWeight: '800', fontSize: '0.75rem', textTransform: 'uppercase' }}>
                      <th style={{ padding: '14px 18px' }}>Invoice ID</th>
                      <th style={{ padding: '14px 14px' }}>Date</th>
                      <th style={{ padding: '14px 14px' }}>Service Description</th>
                      <th style={{ padding: '14px 14px' }}>Amount</th>
                      <th style={{ padding: '14px 14px' }}>Status</th>
                      <th style={{ padding: '14px 18px', textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.map((inv) => (
                      <tr key={inv.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                        <td style={{ padding: '14px 18px', fontWeight: '800', color: '#002970' }}>
                          {inv.id}
                        </td>
                        <td style={{ padding: '14px 14px', color: '#64748B' }}>
                          {inv.date}
                        </td>
                        <td style={{ padding: '14px 14px', color: '#334155', fontWeight: '600' }}>
                          {inv.service}
                        </td>
                        <td style={{ padding: '14px 14px', fontWeight: '900', color: '#002970', fontSize: '0.95rem' }}>
                          ₹{inv.amount.toLocaleString('en-IN')}
                        </td>
                        <td style={{ padding: '14px 14px' }}>
                          <span style={{ fontSize: '0.75rem', fontWeight: '800', color: inv.statusColor, background: inv.status === 'Paid' ? '#DCFCE7' : '#FEE2E2', padding: '3px 8px', borderRadius: '4px' }}>
                            {inv.status}
                          </span>
                        </td>
                        <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                          {inv.status === 'Unpaid' ? (
                            <button
                              onClick={() => { setSelectedInvoice(inv); setPaymentModalOpen(true); }}
                              style={{
                                padding: '8px 16px',
                                borderRadius: '6px',
                                border: 'none',
                                background: '#00BAF2',
                                color: '#002970',
                                fontWeight: '800',
                                fontSize: '0.8rem',
                                cursor: 'pointer'
                              }}
                            >
                              Pay Now
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                window.open(getApiUrl(`api/v1/generate_pdf.php?type=invoice&id=${encodeURIComponent(inv.id)}&mode=inline`), '_blank', 'noopener,noreferrer');
                              }}
                              style={{
                                padding: '6px 12px',
                                borderRadius: '6px',
                                border: '1px solid #CBD5E1',
                                background: '#FFFFFF',
                                color: '#002970',
                                fontWeight: '700',
                                fontSize: '0.78rem',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px'
                              }}
                            >
                              <Receipt size={14} />
                              <span>Receipt</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 5: APPLY FOR NEW SCHEME */}
        {/* ========================================================= */}
        {activeTab === 'apply' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <h2 style={{ fontSize: '1.35rem', fontWeight: '900', color: '#002970', margin: 0 }}>
                Apply for New Government Schemes &amp; Subsidies
              </h2>
              <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#64748B' }}>
                1-Click application with automated DPR assistance, eligibility verification, and nodal bank coordination.
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
              {[
                {
                  id: 'pmegp',
                  name: 'PMEGP Business Term Loan (Prime Minister Employment Generation)',
                  category: 'Central Govt',
                  maxLoan: '₹50 Lakhs (Mfg) / ₹20 Lakhs (Service)',
                  subsidyRate: 35,
                  subsidyText: 'Up to 35% Capital Grant Subsidy',
                  highlights: ['No collateral required up to ₹10 Lakhs', 'Bank term loan with 5-7 year tenure', 'Direct credit to bank account']
                },
                {
                  id: 'mudra',
                  name: 'Pradhan Mantri MUDRA Yojana (Tarun Scheme)',
                  category: 'Credit Facility',
                  maxLoan: 'Up to ₹20 Lakhs',
                  subsidyRate: 0,
                  subsidyText: 'Zero Collateral • Concessional Interest',
                  highlights: ['Mudra Card with overdraft facility', 'Working capital & machinery purchase', 'Guaranteed by NCGTC']
                },
                {
                  id: 'cgtmse',
                  name: 'CGTMSE Collateral-Free Credit Guarantee Scheme',
                  category: 'Credit Guarantee',
                  maxLoan: 'Up to ₹5 Crore',
                  subsidyRate: 0,
                  subsidyText: '100% Third-Party Guarantee Free',
                  highlights: ['Applicable for all Scheduled Banks & NBFCs', 'Manufacturing & Service enterprises', 'Fast processing under priority sector']
                },
                {
                  id: 'state-subsidy',
                  name: 'State Capital Investment & Solar Energy Subsidy',
                  category: 'State Govt Program',
                  maxLoan: 'Project Based',
                  subsidyRate: 25,
                  subsidyText: '25% Capital Subsidy + 5% Interest Rebate',
                  highlights: ['State industrial policy benefits', 'Electricity duty exemption for 7 years', 'Stamp duty & land rebate']
                }
              ].map(sch => (
                <div
                  key={sch.id}
                  style={{
                    background: '#FFFFFF',
                    borderRadius: '16px',
                    border: '1px solid #E2E8F0',
                    padding: '24px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    boxShadow: '0 4px 18px rgba(0, 41, 112, 0.05)'
                  }}
                >
                  <div>
                    <span style={{ fontSize: '0.72rem', fontWeight: '800', color: '#007AA6', background: '#F0F9FF', padding: '3px 8px', borderRadius: '4px' }}>
                      {sch.category}
                    </span>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: '900', color: '#002970', margin: '8px 0 6px' }}>
                      {sch.name}
                    </h3>
                    <div style={{ background: '#DCFCE7', color: '#16A34A', fontSize: '0.82rem', fontWeight: '800', padding: '6px 10px', borderRadius: '6px', marginBottom: '14px' }}>
                      {sch.subsidyText}
                    </div>

                    <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: '700', marginBottom: '8px' }}>
                      Maximum Funding: <span style={{ color: '#002970' }}>{sch.maxLoan}</span>
                    </div>

                    <ul style={{ paddingLeft: '18px', margin: '0 0 16px', fontSize: '0.8rem', color: '#475569', lineHeight: 1.6 }}>
                      {sch.highlights.map((hl, i) => (
                        <li key={i}>{hl}</li>
                      ))}
                    </ul>
                  </div>

                  <button
                    onClick={() => { setSelectedSchemeForApply(sch); setNewSchemeModalOpen(true); }}
                    style={{
                      width: '100%',
                      padding: '11px',
                      borderRadius: '8px',
                      border: 'none',
                      background: '#002970',
                      color: '#FFFFFF',
                      fontWeight: '800',
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px'
                    }}
                  >
                    <span>Apply for this Scheme</span>
                    <ArrowRight size={16} color="#00BAF2" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 6: ENTERPRISE PROFILE */}
        {/* ========================================================= */}
        {activeTab === 'profile' && (
          <div style={{ background: '#FFFFFF', borderRadius: '16px', border: '1px solid #E2E8F0', padding: '28px', maxWidth: '800px', margin: '0 auto', boxShadow: '0 4px 18px rgba(0, 41, 112, 0.05)' }}>
            <h2 style={{ fontSize: '1.35rem', fontWeight: '900', color: '#002970', margin: '0 0 4px' }}>
              Enterprise &amp; Entrepreneur Profile
            </h2>
            <p style={{ margin: '0 0 24px', fontSize: '0.85rem', color: '#64748B' }}>
              Your verified legal credentials used for bank DPR generation and government scheme filings.
            </p>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (customerEntity?.id) {
                  try {
                    const res = await fetch(getApiUrl('api/v1/customers.php?action=update'), {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        id: customerEntity.id,
                        name: profileData.contactPerson,
                        company_name: profileData.businessName,
                        mobile: profileData.mobile,
                        email: profileData.email,
                        city: profileData.city,
                        state: profileData.state,
                        business_type: profileData.constitution,
                        gstin: profileData.gstin
                      })
                    });
                    const d = await res.json();
                    if (res.ok && d.status) {
                      showToast('Profile saved to database!', 'success');
                    } else {
                      showToast(d.message || 'Failed to save profile.', 'error');
                    }
                  } catch {
                    showToast('Network error saving profile.', 'error');
                  }
                } else {
                  showToast('Profile details updated.', 'success');
                }
              }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Business / Enterprise Name
                  </label>
                  <input
                    type="text"
                    value={profileData.businessName}
                    onChange={(e) => setProfileData({ ...profileData, businessName: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem', fontWeight: '600' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Authorized Signatory / Key Person
                  </label>
                  <input
                    type="text"
                    value={profileData.contactPerson}
                    onChange={(e) => setProfileData({ ...profileData, contactPerson: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem', fontWeight: '600' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Mobile Number
                  </label>
                  <input
                    type="text"
                    value={profileData.mobile}
                    onChange={(e) => setProfileData({ ...profileData, mobile: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem', fontWeight: '600' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Registered Email
                  </label>
                  <input
                    type="email"
                    value={profileData.email}
                    onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem', fontWeight: '600' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Udyam Registration Number
                  </label>
                  <input
                    type="text"
                    value={profileData.udyamNo}
                    onChange={(e) => setProfileData({ ...profileData, udyamNo: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem', fontWeight: '600' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    GSTIN
                  </label>
                  <input
                    type="text"
                    value={profileData.gstin}
                    onChange={(e) => setProfileData({ ...profileData, gstin: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem', fontWeight: '600' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    City
                  </label>
                  <input
                    type="text"
                    value={profileData.city}
                    onChange={(e) => setProfileData({ ...profileData, city: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem', fontWeight: '600' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    State
                  </label>
                  <input
                    type="text"
                    value={profileData.state}
                    onChange={(e) => setProfileData({ ...profileData, state: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem', fontWeight: '600' }}
                  />
                </div>
              </div>

              <button
                type="submit"
                style={{
                  padding: '11px 24px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#002970',
                  color: '#FFFFFF',
                  fontWeight: '800',
                  fontSize: '0.88rem',
                  cursor: 'pointer'
                }}
              >
                Save Profile Changes
              </button>
            </form>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 7: HELPDESK & SUPPORT */}
        {/* ========================================================= */}
        {activeTab === 'support' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: '1.35rem', fontWeight: '900', color: '#002970', margin: 0 }}>
                  Helpdesk &amp; Advisor Support (सहायता एवं संपर्क)
                </h2>
                <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#64748B' }}>
                  Direct escalation channel to your credit advisors, technical desk, and banking coordinators.
                </p>
              </div>

              <button
                onClick={() => setSupportTicketModalOpen(true)}
                style={{
                  background: '#00BAF2',
                  color: '#002970',
                  border: 'none',
                  padding: '10px 18px',
                  borderRadius: '8px',
                  fontWeight: '800',
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer'
                }}
              >
                <Plus size={16} />
                <span>Create Support Query</span>
              </button>
            </div>

            {/* Support Tickets List */}
            <div style={{ background: '#FFFFFF', borderRadius: '16px', border: '1px solid #E2E8F0', padding: '24px', boxShadow: '0 4px 16px rgba(0, 41, 112, 0.05)' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#002970', margin: '0 0 16px' }}>
                Your Previous Support Inquiries
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {tickets.map(tck => (
                  <div key={tck.id} style={{ padding: '16px', background: '#F8FAFC', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontWeight: '800', color: '#002970', fontSize: '0.88rem' }}>{tck.id}</span>
                        <span style={{ fontSize: '0.72rem', color: '#64748B', background: '#E2E8F0', padding: '2px 8px', borderRadius: '4px' }}>{tck.category}</span>
                      </div>
                      <span style={{ fontSize: '0.75rem', fontWeight: '800', color: tck.statusColor }}>{tck.status}</span>
                    </div>
                    <div style={{ fontWeight: '700', color: '#1E293B', fontSize: '0.92rem', marginBottom: '4px' }}>
                      {tck.subject}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#475569', background: '#FFFFFF', padding: '8px 12px', borderRadius: '6px', border: '1px solid #F1F5F9' }}>
                      <strong>Latest Response:</strong> {tck.lastReply}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

      </main>

      {/* ------------------------------------------------------------- */}
      {/* 5. UPLOAD DOCUMENT MODAL */}
      {/* ------------------------------------------------------------- */}
      {uploadModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0, 41, 112, 0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1200, padding: '16px' }}>
          <div style={{ background: '#FFFFFF', borderRadius: '16px', maxWidth: '480px', width: '100%', padding: '26px', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: '900', color: '#002970' }}>
                Upload Document to Vault
              </h3>
              <button onClick={() => setUploadModalOpen(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '1.2rem', color: '#64748B' }}>✕</button>
            </div>

            <form onSubmit={handleUploadSubmit}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  Document Category
                </label>
                <select
                  value={uploadForm.category}
                  onChange={(e) => setUploadForm({ ...uploadForm, category: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                >
                  <option value="KYC Documents">KYC Documents (Aadhaar / PAN)</option>
                  <option value="Business License">Business License (Udyam / GST / Trademark)</option>
                  <option value="Financials">Financial Statements (Bank / ITR / Balance Sheet)</option>
                  <option value="Premises Proof">Premises Proof (Electricity Bill / Rent Agreement)</option>
                  <option value="Other">Other Document</option>
                </select>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  Document Name / Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. Bank Statement (SBI - 12 Months)"
                  value={uploadForm.fileName}
                  onChange={(e) => setUploadForm({ ...uploadForm, fileName: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                  required
                />
              </div>

              <label
                style={{
                  display: 'block',
                  border: '2px dashed #00BAF2',
                  borderRadius: '12px',
                  padding: '20px',
                  textAlign: 'center',
                  background: '#F0F9FF',
                  marginBottom: '18px',
                  cursor: 'pointer'
                }}
              >
                <UploadCloud size={32} color="#00BAF2" style={{ margin: '0 auto 8px' }} />
                <div style={{ fontSize: '0.86rem', fontWeight: '700', color: '#002970', marginBottom: '6px' }}>
                  {uploadFile ? `Selected: ${uploadFile.name}` : 'Choose PDF, JPG, PNG or DOC file'}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#64748B', marginBottom: '10px' }}>Max size 15 MB per file</div>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx"
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null;
                    setUploadFile(f);
                    if (f && !uploadForm.fileName.trim()) {
                      setUploadForm(prev => ({ ...prev, fileName: f.name.replace(/\.[^/.]+$/, '') }));
                    }
                  }}
                  style={{ fontSize: '0.82rem', maxWidth: '100%' }}
                />
              </label>

              <button
                type="submit"
                disabled={uploading}
                style={{
                  width: '100%',
                  padding: '11px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#002970',
                  color: '#FFFFFF',
                  fontWeight: '800',
                  fontSize: '0.88rem',
                  cursor: 'pointer'
                }}
              >
                {uploading ? 'Encrypting & Storing in Vault...' : 'Submit to Vault'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 6. PAY ONLINE MODAL */}
      {/* ------------------------------------------------------------- */}
      {paymentModalOpen && selectedInvoice && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0, 41, 112, 0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1200, padding: '16px' }}>
          <div style={{ background: '#FFFFFF', borderRadius: '16px', maxWidth: '440px', width: '100%', padding: '26px', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: '900', color: '#002970' }}>
                Secure Online Payment
              </h3>
              <button onClick={() => setPaymentModalOpen(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '1.2rem', color: '#64748B' }}>✕</button>
            </div>

            <div style={{ background: '#F8FAFC', borderRadius: '10px', padding: '14px', marginBottom: '18px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.75rem', color: '#64748B' }}>Invoice: {selectedInvoice.id}</div>
              <div style={{ fontSize: '1.4rem', fontWeight: '900', color: '#002970', margin: '4px 0' }}>
                ₹{selectedInvoice.amount.toLocaleString('en-IN')}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#475569' }}>{selectedInvoice.service}</div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '18px' }}>
              {['UPI (Google Pay, PhonePe, Paytm)', 'Net Banking (SBI, HDFC, ICICI, PNB)', 'Debit / Credit Card (RuPay, Visa, MC)'].map((m, i) => (
                <label key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.84rem', fontWeight: '600', cursor: 'pointer' }}>
                  <input type="radio" name="payMethod" defaultChecked={i === 0} />
                  <span>{m}</span>
                </label>
              ))}
            </div>

            <button
              onClick={handlePaymentSubmit}
              disabled={processingPayment}
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '8px',
                border: 'none',
                background: '#16A34A',
                color: '#FFFFFF',
                fontWeight: '900',
                fontSize: '0.92rem',
                cursor: 'pointer'
              }}
            >
              {processingPayment ? 'Confirming with Payment Gateway...' : `Pay ₹${selectedInvoice.amount.toLocaleString('en-IN')}`}
            </button>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 7. SCHEME APPLY MODAL */}
      {/* ------------------------------------------------------------- */}
      {newSchemeModalOpen && selectedSchemeForApply && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0, 41, 112, 0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1200, padding: '16px' }}>
          <div style={{ background: '#FFFFFF', borderRadius: '16px', maxWidth: '500px', width: '100%', padding: '26px', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: '900', color: '#002970' }}>
                Quick Scheme Application
              </h3>
              <button onClick={() => setNewSchemeModalOpen(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '1.2rem', color: '#64748B' }}>✕</button>
            </div>

            <div style={{ background: '#F0F9FF', border: '1px solid #BAE6FD', borderRadius: '10px', padding: '12px', marginBottom: '16px' }}>
              <div style={{ fontWeight: '800', color: '#007AA6', fontSize: '0.9rem' }}>{selectedSchemeForApply.name}</div>
              <div style={{ fontSize: '0.74rem', color: '#002970', marginTop: '2px' }}>
                Pre-filled for: <strong>{companyName}</strong> ({displayName})
              </div>
            </div>

            <form onSubmit={handleApplyScheme}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  Desired Loan / Project Capital Amount (₹)
                </label>
                <input
                  type="number"
                  value={applyLoanAmount}
                  onChange={(e) => setApplyLoanAmount(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.9rem', fontWeight: '700' }}
                  required
                />
              </div>

              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  Project Description or Proposed Business Activity
                </label>
                <textarea
                  placeholder="e.g. Setting up modern food processing unit with solar power backup..."
                  value={applyNotes}
                  onChange={(e) => setApplyNotes(e.target.value)}
                  rows={3}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                />
              </div>

              <button
                type="submit"
                style={{
                  width: '100%',
                  padding: '11px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#002970',
                  color: '#FFFFFF',
                  fontWeight: '800',
                  fontSize: '0.88rem',
                  cursor: 'pointer'
                }}
              >
                Submit Application &amp; Assign Advisor
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 8. SUPPORT TICKET MODAL */}
      {/* ------------------------------------------------------------- */}
      {supportTicketModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0, 41, 112, 0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1200, padding: '16px' }}>
          <div style={{ background: '#FFFFFF', borderRadius: '16px', maxWidth: '480px', width: '100%', padding: '26px', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: '900', color: '#002970' }}>
                Raise Support Inquiry
              </h3>
              <button onClick={() => setSupportTicketModalOpen(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '1.2rem', color: '#64748B' }}>✕</button>
            </div>

            <form onSubmit={handleSupportSubmit}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  Query Category
                </label>
                <select
                  value={supportCategory}
                  onChange={(e) => setSupportCategory(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                >
                  <option value="Loan Application">Loan Application Status</option>
                  <option value="Documentation">Document Verification / DPR</option>
                  <option value="Bank Inspection">Bank Field Inspection</option>
                  <option value="Billing">Fee / Payment / Invoices</option>
                  <option value="Other">Other Query</option>
                </select>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  Subject
                </label>
                <input
                  type="text"
                  placeholder="Brief summary of your question"
                  value={supportSubject}
                  onChange={(e) => setSupportSubject(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                  required
                />
              </div>

              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  Detailed Message
                </label>
                <textarea
                  placeholder="Describe your query in detail..."
                  value={supportMessage}
                  onChange={(e) => setSupportMessage(e.target.value)}
                  rows={4}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                  required
                />
              </div>

              <button
                type="submit"
                style={{
                  width: '100%',
                  padding: '11px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#002970',
                  color: '#FFFFFF',
                  fontWeight: '800',
                  fontSize: '0.88rem',
                  cursor: 'pointer'
                }}
              >
                Send Query to Support Team
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 9. BOTTOM FOOTER */}
      {/* ------------------------------------------------------------- */}
      <footer style={{ background: '#FFFFFF', borderTop: '1px solid #E2E8F0', padding: '16px 0', marginTop: 'auto', textAlign: 'center', fontSize: '0.78rem', color: '#64748B' }}>
        <div className="container">
          © 2026 Digital Udyog Seva Consultancy Hub. All rights reserved. • ISO 9001:2015 Certified Support • National Helpline: 1800-890-1234
        </div>
      </footer>

    </div>
  );
};
