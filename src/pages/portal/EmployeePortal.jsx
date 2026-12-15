import React, { useState, useEffect, useMemo } from 'react';
import { useRouter, getApiUrl } from '../../router/Router';
import { useApp } from '../../context/AppContext';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  Briefcase,
  FileCheck,
  Award,
  Calculator,
  Receipt,
  CreditCard,
  BarChart3,
  Clock,
  CheckCircle2,
  Calendar,
  FileText,
  Download,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Sparkles,
  CheckSquare,
  Square,
  Plus,
  Building2,
  AlertCircle,
  ChevronRight,
  Lock
} from 'lucide-react';

// CRM Workspace Modules (loaded inside Staff Portal based on Role Permissions)
import { LeadsModule } from '../admin/modules/LeadsModule';
import { CustomersModule } from '../admin/modules/CustomersModule';
import { ProjectsModule } from '../admin/modules/ProjectsModule';
import { DocumentsModule } from '../admin/modules/DocumentsModule';
import { SchemesModule } from '../admin/modules/SchemesModule';
import { EligibilityScorecardModule } from '../admin/modules/EligibilityScorecardModule';
import { BillingInvoicesModule } from '../admin/modules/BillingInvoicesModule';
import { PaymentsAccountsModule } from '../admin/modules/PaymentsAccountsModule';
import { ReportsModule } from '../admin/modules/ReportsModule';

export const EmployeePortal = () => {
  const { navigate } = useRouter();
  const { showToast } = useApp();

  // Auth & Role Permissions State
  const [authUser, setAuthUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('dus_auth_user')) || null;
    } catch {
      return null;
    }
  });
  const [linkedEntity, setLinkedEntity] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('dus_linked_entity')) || null;
    } catch {
      return null;
    }
  });
  const [permissions, setPermissions] = useState(() => {
    try {
      const p = JSON.parse(localStorage.getItem('dus_permissions'));
      return Array.isArray(p) ? p : [];
    } catch {
      return [];
    }
  });

  // UI Navigation State
  const [activeTab, setActiveTab] = useState('workspace');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Attendance & Leave State (Persisted in MySQL)
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [checkTime, setCheckTime] = useState('--:--');
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [leaveForm, setLeaveForm] = useState({
    type: 'Casual Leave',
    fromDate: '',
    toDate: '',
    reason: ''
  });
  const [leaveHistory, setLeaveHistory] = useState([]);

  // Daily Staff Task Queue
  const [tasks, setTasks] = useState([]);

  // Sync live role & permissions from backend /me
  useEffect(() => {
    const token = localStorage.getItem('dus_auth_token');
    if (!token) return;

    fetch(getApiUrl('api/v1/auth.php?action=me'), {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (data && data.success && data.user) {
          setAuthUser(data.user);
          localStorage.setItem('dus_auth_user', JSON.stringify(data.user));
          if (data.linked_entity) {
            setLinkedEntity(data.linked_entity);
            localStorage.setItem('dus_linked_entity', JSON.stringify(data.linked_entity));
          }
          if (Array.isArray(data.permissions)) {
            setPermissions(data.permissions);
            localStorage.setItem('dus_permissions', JSON.stringify(data.permissions));
          }
        }
      })
      .catch(() => {
        // Offline / fallback to cached localStorage permissions
      });
  }, []);

  // Sync Attendance & Leaves from MySQL
  useEffect(() => {
    const code = linkedEntity?.employee_code || linkedEntity?.emp_code || authUser?.employee_code || authUser?.emp_code || 'EMP-001';
    fetch(getApiUrl(`api/v1/hrms_portal.php?action=my_status&emp_code=${encodeURIComponent(code)}`))
      .then(r => r.json())
      .then(data => {
        if (data.status) {
          if (data.attendance) {
            const att = data.attendance;
            const checkedIn = att.status === 'Checked In';
            setIsCheckedIn(checkedIn);
            setCheckTime(checkedIn ? (att.check_in_time || '--:--') : (att.check_out_time || '--:--'));
          }
          if (Array.isArray(data.leaves)) {
            setLeaveHistory(
              data.leaves.map(lv => ({
                id: lv.leave_code,
                type: lv.leave_type,
                dates: lv.to_date && lv.to_date !== lv.from_date ? `${lv.from_date} to ${lv.to_date}` : lv.from_date,
                status: lv.status,
                color: lv.status === 'Approved' ? '#16A34A' : lv.status === 'Rejected' ? '#DC2626' : '#F59E0B'
              }))
            );
          }
        }
      })
      .catch(() => {});

    fetch(getApiUrl('api/v1/projects.php?action=list_tasks'))
      .then(r => r.json())
      .then(res => {
        if (res.status && Array.isArray(res.data)) {
          setTasks(res.data.map(tk => ({
            id: tk.id,
            title: tk.title,
            module: 'projects',
            due: tk.due_date || 'Scheduled',
            priority: tk.priority || 'Medium',
            done: String(tk.status || '').toLowerCase() === 'completed'
          })));
        }
      })
      .catch(() => {});
  }, [linkedEntity, authUser]);

  // Role-Wise Permission Checker (supports dot & underscore keys + wildcard)
  const hasAnyPermission = (requiredKeys = []) => {
    if (!requiredKeys || requiredKeys.length === 0) return true;
    const isSuper =
      authUser?.user_type === 'super_admin' ||
      authUser?.user_type === 'admin' ||
      authUser?.role_id === 1 ||
      permissions.includes('*');
    if (isSuper) return true;

    const normalizedUserPerms = new Set(
      permissions.map(p => String(p).toLowerCase().trim())
    );

    // If legacy account has zero permissions configured, allow core operational modules
    if (normalizedUserPerms.size === 0) {
      const defaultCore = ['leads', 'customers', 'projects', 'documents', 'eligibility'];
      return requiredKeys.some(k => defaultCore.some(core => k.toLowerCase().includes(core)));
    }

    return requiredKeys.some(key => {
      const lower = key.toLowerCase();
      const dotForm = lower.replace(/_/g, '.');
      const underForm = lower.replace(/\./g, '_');
      return (
        normalizedUserPerms.has(lower) ||
        normalizedUserPerms.has(dotForm) ||
        normalizedUserPerms.has(underForm)
      );
    });
  };

  // Define all Staff CRM Modules gated by Role Permissions
  const allModules = useMemo(() => [
    {
      id: 'workspace',
      label: 'My Work & Attendance',
      group: 'MY DESK',
      icon: LayoutDashboard,
      requiredPermissions: [], // Always available to logged-in staff
      description: 'Attendance punch, daily task queue, leave requests & payslips'
    },
    {
      id: 'leads',
      label: 'Leads & Follow-ups',
      group: 'CRM PIPELINE',
      icon: Users,
      requiredPermissions: ['leads.view', 'leads.create', 'leads.edit', 'leads_view'],
      component: LeadsModule,
      description: 'Manage assigned enquiries, telecalling follow-ups & pipeline'
    },
    {
      id: 'customers',
      label: 'Customers (360°)',
      group: 'CRM PIPELINE',
      icon: UserCheck,
      requiredPermissions: ['customers.view', 'customers.manage', 'customers_view'],
      component: CustomersModule,
      description: 'View client profiles, KYC & linked business accounts'
    },
    {
      id: 'projects',
      label: 'Loan Cases & Projects',
      group: 'OPERATIONS',
      icon: Briefcase,
      requiredPermissions: ['projects.view', 'projects.manage', 'projects_view'],
      component: ProjectsModule,
      description: 'Track DPR, CMA, bank submissions & 4-stage loan progress'
    },
    {
      id: 'documents',
      label: 'Document Vault',
      group: 'OPERATIONS',
      icon: FileCheck,
      requiredPermissions: ['documents.view', 'documents.upload', 'documents.verify', 'documents_view'],
      component: DocumentsModule,
      description: 'Upload, review and verify client KYC & project documents'
    },
    {
      id: 'schemes',
      label: 'Schemes Catalog',
      group: 'ADVISORY',
      icon: Award,
      requiredPermissions: ['schemes.view', 'schemes_view'],
      component: SchemesModule,
      description: 'Browse Central & State MSME subsidy schemes'
    },
    {
      id: 'eligibility',
      label: 'Eligibility & Scorecard',
      group: 'ADVISORY',
      icon: Calculator,
      requiredPermissions: ['eligibility.assess', 'schemes.view', 'eligibility_assess'],
      component: EligibilityScorecardModule,
      description: 'Run 100-point eligibility checks & generate client reports'
    },
    {
      id: 'billing',
      label: 'Invoices & Quotations',
      group: 'FINANCE',
      icon: Receipt,
      requiredPermissions: ['billing.view', 'billing.create', 'invoices_view'],
      component: BillingInvoicesModule,
      description: 'Create client invoices, check rates & share PhonePe links'
    },
    {
      id: 'payments',
      label: 'Payments & Ledger',
      group: 'FINANCE',
      icon: CreditCard,
      requiredPermissions: ['payments.view', 'billing.view', 'payments_view'],
      component: PaymentsAccountsModule,
      description: 'Track fee collections, PhonePe transactions & client ledger'
    },
    {
      id: 'reports',
      label: 'Reports & Analytics',
      group: 'INSIGHTS',
      icon: BarChart3,
      requiredPermissions: ['reports.view', 'reports_view'],
      component: ReportsModule,
      description: 'View conversion, disbursement & operational metrics'
    }
  ], [permissions, authUser]);

  const permittedModules = useMemo(
    () => allModules.filter(m => hasAnyPermission(m.requiredPermissions)),
    [allModules, permissions, authUser]
  );

  // Ensure activeTab is always valid for current role
  useEffect(() => {
    if (!permittedModules.some(m => m.id === activeTab)) {
      setActiveTab('workspace');
    }
  }, [permittedModules, activeTab]);

  const currentModuleObj = permittedModules.find(m => m.id === activeTab) || permittedModules[0];
  const ActiveComponent = currentModuleObj?.component || null;

  const staffName = authUser?.name || linkedEntity?.name || 'Staff Member';
  const roleName = authUser?.role_name || linkedEntity?.designation || 'CRM Executive';
  const empCode = linkedEntity?.employee_code || linkedEntity?.emp_code || authUser?.employee_code || authUser?.emp_code || 'EMP-001';
  const department = linkedEntity?.department || 'Operations & Advisory';

  const handleToggleAttendance = async () => {
    const punchType = isCheckedIn ? 'out' : 'in';
    try {
      const res = await fetch(getApiUrl('api/v1/hrms_portal.php?action=punch'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emp_code: empCode, staff_name: staffName, punch_type: punchType })
      });
      const data = await res.json();
      if (res.ok && data.status) {
        setIsCheckedIn(data.checked_in);
        setCheckTime(data.time);
        showToast(data.message, data.checked_in ? 'success' : 'info');
      } else {
        showToast(data.message || 'Failed to record attendance.', 'error');
      }
    } catch {
      showToast('Network error recording attendance.', 'error');
    }
  };

  const handleToggleTask = async (taskId) => {
    const target = tasks.find(t => t.id === taskId);
    const nextDone = target ? !target.done : true;
    setTasks(prev =>
      prev.map(t => (t.id === taskId ? { ...t, done: nextDone } : t))
    );
    try {
      await fetch(getApiUrl('api/v1/projects.php?action=toggle_task'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: taskId, status: nextDone ? 'Completed' : 'Pending' })
      });
    } catch {}
  };

  const handleLeaveSubmit = async (e) => {
    e.preventDefault();
    if (!leaveForm.fromDate || !leaveForm.reason.trim()) {
      showToast('Please select a date and enter a reason.', 'error');
      return;
    }
    try {
      const res = await fetch(getApiUrl('api/v1/hrms_portal.php?action=apply_leave'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emp_code: empCode,
          staff_name: staffName,
          leave_type: leaveForm.type,
          from_date: leaveForm.fromDate,
          to_date: leaveForm.toDate || leaveForm.fromDate,
          reason: leaveForm.reason
        })
      });
      const data = await res.json();
      if (res.ok && data.status) {
        const lv = data.data;
        setLeaveHistory(prev => [
          {
            id: lv.leave_code,
            type: lv.leave_type,
            dates: lv.to_date && lv.to_date !== lv.from_date ? `${lv.from_date} to ${lv.to_date}` : lv.from_date,
            status: lv.status,
            color: '#F59E0B'
          },
          ...prev
        ]);
        setLeaveModalOpen(false);
        setLeaveForm({ type: 'Casual Leave', fromDate: '', toDate: '', reason: '' });
        showToast('Leave request saved to database.', 'success');
      } else {
        showToast(data.message || 'Failed to submit leave request.', 'error');
      }
    } catch {
      showToast('Network error submitting leave request.', 'error');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('dus_auth_token');
    localStorage.removeItem('dus_auth_user');
    localStorage.removeItem('dus_portal');
    localStorage.removeItem('dus_permissions');
    localStorage.removeItem('dus_linked_entity');
    showToast('Signed out from Staff Workspace.', 'success');
    navigate('/employee/login');
  };

  const openPayslipPdf = () => {
    const url = getApiUrl(`api/v1/generate_pdf.php?type=payslip&id=${encodeURIComponent(empCode)}&mode=inline`);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const groupedModules = useMemo(() => {
    const groups = {};
    permittedModules.forEach(mod => {
      if (!groups[mod.group]) groups[mod.group] = [];
      groups[mod.group].push(mod);
    });
    return Object.entries(groups);
  }, [permittedModules]);

  const pendingTasksCount = tasks.filter(t => !t.done).length;

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#F4F8FC', fontFamily: 'Inter, system-ui, sans-serif' }}>
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            zIndex: 40
          }}
        />
      )}

      {/* LEFT SIDEBAR: ROLE-WISE STAFF CRM NAVIGATION */}
      <aside
        style={{
          width: '270px',
          background: '#002970',
          color: '#FFFFFF',
          display: 'flex',
          flexDirection: 'column',
          flexShrink: 0,
          position: mobileMenuOpen ? 'fixed' : 'sticky',
          top: 0,
          left: 0,
          height: '100vh',
          zIndex: 50,
          transform: mobileMenuOpen ? 'translateX(0)' : undefined,
          boxShadow: '4px 0 20px rgba(0, 41, 112, 0.12)'
        }}
        className={mobileMenuOpen ? '' : 'hidden-mobile-sidebar'}
      >
        {/* Brand Header */}
        <div style={{ padding: '18px 20px', borderBottom: '1px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#00BAF2', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: '#002970', fontSize: '15px' }}>
              DU
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '14px', lineHeight: 1.2 }}>Digital Udyog Seva</div>
              <div style={{ fontSize: '11px', color: '#7DD3FC', fontWeight: 600, letterSpacing: '0.3px' }}>STAFF CRM WORKSPACE</div>
            </div>
          </div>
          {mobileMenuOpen && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              style={{ background: 'transparent', border: 'none', color: '#FFFFFF', cursor: 'pointer', padding: '4px' }}
            >
              <X size={20} />
            </button>
          )}
        </div>

        {/* Staff Identity & Role Card */}
        <div style={{ margin: '14px 14px 8px', padding: '12px 14px', borderRadius: '10px', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)' }}>
          <div style={{ fontWeight: 700, fontSize: '14px', color: '#FFFFFF' }}>{staffName}</div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', marginTop: '4px', padding: '2px 8px', borderRadius: '999px', background: 'rgba(0, 186, 242, 0.2)', color: '#7DD3FC', fontSize: '11px', fontWeight: 600 }}>
            <ShieldCheck size={12} />
            {roleName}
          </div>
          <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.68)', marginTop: '6px' }}>
            {empCode} • {department}
          </div>
        </div>

        {/* Role-Filtered Modules List */}
        <nav style={{ flex: 1, overflowY: 'auto', padding: '8px 12px 20px' }}>
          {groupedModules.map(([groupName, items]) => (
            <div key={groupName} style={{ marginBottom: '14px' }}>
              <div style={{ fontSize: '10px', fontWeight: 700, color: 'rgba(255,255,255,0.48)', letterSpacing: '0.8px', padding: '4px 10px', marginBottom: '4px' }}>
                {groupName}
              </div>
              {items.map(mod => {
                const IconComp = mod.icon;
                const isActive = activeTab === mod.id;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(mod.id);
                      setMobileMenuOpen(false);
                    }}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 12px',
                      marginBottom: '4px',
                      borderRadius: '8px',
                      border: 'none',
                      cursor: 'pointer',
                      textAlign: 'left',
                      fontSize: '13px',
                      fontWeight: isActive ? 700 : 500,
                      background: isActive ? '#00BAF2' : 'transparent',
                      color: isActive ? '#002970' : 'rgba(255,255,255,0.88)',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <IconComp size={17} />
                      {mod.label}
                    </span>
                    {mod.id === 'workspace' && pendingTasksCount > 0 && (
                      <span style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        padding: '1px 7px',
                        borderRadius: '999px',
                        background: isActive ? '#002970' : 'rgba(255,255,255,0.18)',
                        color: '#FFFFFF'
                      }}>
                        {pendingTasksCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Sign Out Footer */}
        <div style={{ padding: '12px 14px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <button
            type="button"
            onClick={handleLogout}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              padding: '10px',
              borderRadius: '8px',
              border: '1px solid rgba(255,255,255,0.2)',
              background: 'rgba(255,255,255,0.06)',
              color: '#FFFFFF',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </aside>

      {/* MAIN WORKSPACE CONTENT */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* TOPBAR */}
        <header
          style={{
            background: '#FFFFFF',
            borderBottom: '1px solid #E2E8F0',
            padding: '12px 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'sticky',
            top: 0,
            zIndex: 30,
            gap: '12px',
            flexWrap: 'wrap'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="show-mobile-only"
              style={{
                padding: '8px',
                borderRadius: '8px',
                border: '1px solid #E2E8F0',
                background: '#F8FAFC',
                color: '#002970',
                cursor: 'pointer'
              }}
              aria-label="Open Staff Menu"
            >
              <Menu size={20} />
            </button>
            <div>
              <h1 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#002970' }}>
                {currentModuleObj?.label || 'My Work & Attendance'}
              </h1>
              <div style={{ fontSize: '12px', color: '#64748B' }}>
                {currentModuleObj?.description}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            {/* Quick Attendance Status Pill */}
            <button
              type="button"
              onClick={handleToggleAttendance}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 14px',
                borderRadius: '999px',
                border: '1px solid',
                borderColor: isCheckedIn ? '#BBF7D0' : '#FED7AA',
                background: isCheckedIn ? '#F0FDF4' : '#FFF7ED',
                color: isCheckedIn ? '#15803D' : '#C2410C',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              <Clock size={14} />
              {isCheckedIn ? `Checked In • ${checkTime}` : `Checked Out • Punch In`}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 12px',
                borderRadius: '8px',
                border: '1px solid #E2E8F0',
                background: '#FFFFFF',
                color: '#475569',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              <LogOut size={14} /> Sign Out
            </button>
          </div>
        </header>

        {/* ACTIVE WORKSPACE BODY */}
        <main style={{ flex: 1, padding: activeTab === 'workspace' ? '24px' : '16px 20px', overflowY: 'auto' }}>
          {activeTab !== 'workspace' && ActiveComponent ? (
            <div style={{ background: '#FFFFFF', borderRadius: '14px', border: '1px solid #E2E8F0', padding: '16px', boxShadow: '0 2px 10px rgba(0,0,0,0.03)' }}>
              <ActiveComponent />
            </div>
          ) : (
            <div style={{ maxWidth: '1240px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Welcome & Attendance Banner */}
              <div
                style={{
                  background: 'linear-gradient(135deg, #002970 0%, #0042A6 100%)',
                  color: '#FFFFFF',
                  borderRadius: '16px',
                  padding: '24px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '20px',
                  boxShadow: '0 10px 25px rgba(0, 41, 112, 0.14)'
                }}
              >
                <div>
                  <div style={{ fontSize: '12px', color: '#7DD3FC', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.6px' }}>
                    Welcome back • {roleName}
                  </div>
                  <h2 style={{ margin: '4px 0 6px', fontSize: '24px', fontWeight: 800 }}>
                    Good Day, {staffName}
                  </h2>
                  <p style={{ margin: 0, fontSize: '13px', color: 'rgba(255,255,255,0.82)', maxWidth: '600px' }}>
                    You have <strong>{pendingTasksCount} pending tasks</strong> and access to{' '}
                    <strong>{permittedModules.length - 1} assigned CRM modules</strong> for your role.
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <div style={{ background: 'rgba(255,255,255,0.1)', padding: '12px 18px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.16)' }}>
                    <div style={{ fontSize: '11px', color: '#7DD3FC', fontWeight: 600 }}>TODAY&apos;S PUNCH</div>
                    <div style={{ fontSize: '20px', fontWeight: 800 }}>{checkTime}</div>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleAttendance}
                    style={{
                      padding: '12px 20px',
                      borderRadius: '10px',
                      border: 'none',
                      background: isCheckedIn ? '#00BAF2' : '#22C55E',
                      color: '#002970',
                      fontWeight: 800,
                      fontSize: '14px',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                  >
                    <Clock size={17} />
                    {isCheckedIn ? 'Punch Out' : 'Punch In Now'}
                  </button>
                </div>
              </div>

              {/* Quick Access CRM Modules Grid (Role-Wise) */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#002970' }}>
                    Assigned CRM Work Modules
                  </h3>
                  <span style={{ fontSize: '12px', color: '#64748B', fontWeight: 600 }}>
                    Role: {roleName}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '14px' }}>
                  {permittedModules
                    .filter(m => m.id !== 'workspace')
                    .map(mod => {
                      const IconComp = mod.icon;
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          onClick={() => setActiveTab(mod.id)}
                          style={{
                            background: '#FFFFFF',
                            border: '1px solid #E2E8F0',
                            borderRadius: '12px',
                            padding: '16px',
                            textAlign: 'left',
                            cursor: 'pointer',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '10px',
                            boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#EFF6FF', color: '#002970', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <IconComp size={20} />
                            </div>
                            <ChevronRight size={16} color="#94A3B8" />
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '14px', color: '#0F172A' }}>{mod.label}</div>
                            <div style={{ fontSize: '12px', color: '#64748B', marginTop: '3px', lineHeight: 1.4 }}>{mod.description}</div>
                          </div>
                        </button>
                      );
                    })}
                </div>
              </div>

              {/* Two Column: Daily Task Queue & HRMS (Leave + Payslip + Role Permissions) */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '18px' }}>
                {/* Daily Work Queue */}
                <div style={{ background: '#FFFFFF', borderRadius: '14px', border: '1px solid #E2E8F0', padding: '18px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                    <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#002970' }}>
                      Today&apos;s Assigned Work Queue
                    </h3>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#00BAF2' }}>
                      {pendingTasksCount} Pending
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {tasks.map(task => {
                      const canOpenModule = permittedModules.some(m => m.id === task.module);
                      return (
                        <div
                          key={task.id}
                          style={{
                            padding: '12px',
                            borderRadius: '10px',
                            border: '1px solid #E2E8F0',
                            background: task.done ? '#F8FAFC' : '#FFFFFF',
                            display: 'flex',
                            alignItems: 'flex-start',
                            justifyContent: 'space-between',
                            gap: '10px'
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleTask(task.id)}
                            style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: task.done ? '#16A34A' : '#64748B', marginTop: '2px' }}
                            aria-label="Toggle task status"
                          >
                            {task.done ? <CheckSquare size={18} /> : <Square size={18} />}
                          </button>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '13px', fontWeight: 600, color: task.done ? '#94A3B8' : '#0F172A', textDecoration: task.done ? 'line-through' : 'none' }}>
                              {task.title}
                            </div>
                            <div style={{ fontSize: '11px', color: '#64748B', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span>Due: {task.due}</span>
                              <span>•</span>
                              <span style={{ fontWeight: 700, color: task.priority === 'High' ? '#DC2626' : '#002970' }}>
                                {task.priority}
                              </span>
                            </div>
                          </div>
                          {canOpenModule && !task.done && (
                            <button
                              type="button"
                              onClick={() => setActiveTab(task.module)}
                              style={{
                                padding: '5px 10px',
                                borderRadius: '6px',
                                border: '1px solid #BAE6FD',
                                background: '#F0F9FF',
                                color: '#0369A1',
                                fontSize: '11px',
                                fontWeight: 700,
                                cursor: 'pointer'
                              }}
                            >
                              Open
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* HRMS: Leave, Salary Slip & Assigned Permissions */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {/* Salary & Leave Actions */}
                  <div style={{ background: '#FFFFFF', borderRadius: '14px', border: '1px solid #E2E8F0', padding: '18px' }}>
                    <h3 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 700, color: '#002970' }}>
                      HR Self-Service (Salary &amp; Leave)
                    </h3>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '14px' }}>
                      <button
                        type="button"
                        onClick={openPayslipPdf}
                        style={{
                          padding: '12px',
                          borderRadius: '10px',
                          border: '1px solid #E2E8F0',
                          background: '#F8FAFC',
                          color: '#002970',
                          fontWeight: 700,
                          fontSize: '13px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '8px'
                        }}
                      >
                        <Download size={16} /> My Payslip PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => setLeaveModalOpen(true)}
                        style={{
                          padding: '12px',
                          borderRadius: '10px',
                          border: 'none',
                          background: '#002970',
                          color: '#FFFFFF',
                          fontWeight: 700,
                          fontSize: '13px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '8px'
                        }}
                      >
                        <Plus size={16} /> Apply Leave
                      </button>
                    </div>

                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748B', marginBottom: '8px' }}>
                      Recent Leave Requests
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {leaveHistory.map(lv => (
                        <div key={lv.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px', borderRadius: '8px', background: '#F8FAFC', fontSize: '12px' }}>
                          <div>
                            <span style={{ fontWeight: 700, color: '#0F172A' }}>{lv.type}</span>
                            <span style={{ color: '#64748B', marginLeft: '8px' }}>{lv.dates}</span>
                          </div>
                          <span style={{ fontWeight: 700, color: lv.color }}>{lv.status}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Role Permissions Audit Card */}
                  <div style={{ background: '#FFFFFF', borderRadius: '14px', border: '1px solid #E2E8F0', padding: '18px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                      <ShieldCheck size={17} color="#00BAF2" />
                      <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#002970' }}>
                        Role Permissions ({roleName})
                      </h3>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {permissions.length > 0 ? (
                        permissions.slice(0, 14).map((perm, idx) => (
                          <span
                            key={idx}
                            style={{
                              fontSize: '11px',
                              fontWeight: 600,
                              padding: '3px 9px',
                              borderRadius: '999px',
                              background: '#F0F9FF',
                              color: '#0369A1',
                              border: '1px solid #BAE6FD'
                            }}
                          >
                            {perm}
                          </span>
                        ))
                      ) : (
                        <span style={{ fontSize: '12px', color: '#64748B' }}>
                          Standard Staff Operational Access (Leads, Customers, Projects, Documents, Eligibility)
                        </span>
                      )}
                      {permissions.length > 14 && (
                        <span style={{ fontSize: '11px', color: '#64748B', padding: '3px 6px' }}>
                          +{permissions.length - 14} more
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* LEAVE REQUEST MODAL */}
      {leaveModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: '16px'
          }}
        >
          <div style={{ background: '#FFFFFF', borderRadius: '16px', width: '100%', maxWidth: '440px', padding: '24px', boxShadow: '0 20px 50px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#002970' }}>Apply for Leave</h3>
              <button type="button" onClick={() => setLeaveModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleLeaveSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>Leave Type</label>
                <select
                  value={leaveForm.type}
                  onChange={e => setLeaveForm({ ...leaveForm, type: e.target.value })}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px' }}
                >
                  <option value="Casual Leave">Casual Leave</option>
                  <option value="Sick Leave">Sick Leave</option>
                  <option value="Earned Leave">Earned Leave</option>
                  <option value="Half Day">Half Day</option>
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>From Date</label>
                  <input
                    type="date"
                    required
                    value={leaveForm.fromDate}
                    onChange={e => setLeaveForm({ ...leaveForm, fromDate: e.target.value })}
                    style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>To Date</label>
                  <input
                    type="date"
                    value={leaveForm.toDate}
                    onChange={e => setLeaveForm({ ...leaveForm, toDate: e.target.value })}
                    style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px' }}
                  />
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>Reason</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Brief reason for leave..."
                  value={leaveForm.reason}
                  onChange={e => setLeaveForm({ ...leaveForm, reason: e.target.value })}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px', resize: 'vertical' }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => setLeaveModalOpen(false)}
                  style={{ padding: '10px 16px', borderRadius: '8px', border: '1px solid #E2E8F0', background: '#FFFFFF', color: '#475569', fontWeight: 600, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ padding: '10px 18px', borderRadius: '8px', border: 'none', background: '#002970', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}
                >
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Responsive Sidebar Helper Styles */}
      <style>{`
        .show-mobile-only { display: none; }
        @media (max-width: 900px) {
          .hidden-mobile-sidebar { display: none !important; }
          .show-mobile-only { display: inline-flex !important; }
        }
      `}</style>
    </div>
  );
};
