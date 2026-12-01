import React, { useState, useEffect } from 'react';
import { getApiUrl } from '../../../router/Router';
import { useApp } from '../../../context/AppContext';
import {
  ShieldCheck,
  Plus,
  Check,
  Save,
  Users,
  Lock,
  CheckSquare,
  Square,
  RefreshCw
} from 'lucide-react';

// Standardized Module Permission Matrix
const PERMISSION_MODULES = [
  {
    module: 'Lead Management & CRM',
    keys: [
      { key: 'leads.view', label: 'View Leads' },
      { key: 'leads.create', label: 'Create Lead' },
      { key: 'leads.edit', label: 'Edit / Follow-up' },
      { key: 'leads.assign', label: 'Assign Staff' },
      { key: 'leads.delete', label: 'Delete Lead' }
    ]
  },
  {
    module: 'Customer 360° & Portal',
    keys: [
      { key: 'customers.view', label: 'View Customers' },
      { key: 'customers.create', label: 'Add Customer' },
      { key: 'customers.manage', label: 'Edit / 360° Access' },
      { key: 'customers.delete', label: 'Delete Customer' }
    ]
  },
  {
    module: 'Projects & Workflow (4-Stage)',
    keys: [
      { key: 'projects.view', label: 'View Projects' },
      { key: 'projects.create', label: 'Create Project' },
      { key: 'projects.manage', label: 'Update Stage & Dept' }
    ]
  },
  {
    module: 'Documents Vault',
    keys: [
      { key: 'documents.view', label: 'View Documents' },
      { key: 'documents.upload', label: 'Upload Docs' },
      { key: 'documents.verify', label: 'Verify / Reject' }
    ]
  },
  {
    module: 'Schemes & Eligibility',
    keys: [
      { key: 'schemes.view', label: 'View Schemes' },
      { key: 'schemes.manage', label: 'Add / Edit Schemes' },
      { key: 'eligibility.assess', label: 'Run Eligibility & PDF' }
    ]
  },
  {
    module: 'Billing, Invoices & Payments',
    keys: [
      { key: 'billing.view', label: 'View Invoices' },
      { key: 'billing.create', label: 'Create Invoice' },
      { key: 'billing.record_payment', label: 'Record Payment' }
    ]
  },
  {
    module: 'Staff, Attendance & Payroll',
    keys: [
      { key: 'staff.view', label: 'View Staff' },
      { key: 'staff.manage', label: 'Add / Edit Staff' },
      { key: 'attendance.punch', label: 'Punch Attendance' },
      { key: 'attendance.manage', label: 'Manage Attendance' },
      { key: 'payroll.view', label: 'View Payslips' },
      { key: 'payroll.process', label: 'Process Payroll' }
    ]
  },
  {
    module: 'Reports, Settings & Roles',
    keys: [
      { key: 'reports.view', label: 'View Reports' },
      { key: 'settings.manage', label: 'System Settings' },
      { key: 'roles_manage', label: 'Manage Roles & Permissions' }
    ]
  }
];

const DEPARTMENTS = [
  'All Departments',
  'Management & Admin',
  'Sales & Telecalling',
  'Support & Relationship',
  'Operations & Banking',
  'Accounts & Billing',
  'HR & Payroll',
  'Customer Portal'
];

const inferDepartment = (role) => {
  if (role.department) return role.department;
  const k = `${role.role_key || ''} ${role.role_name || ''} ${role.description || ''}`.toLowerCase();
  if (k.includes('sales') || k.includes('telecaller')) return 'Sales & Telecalling';
  if (k.includes('relationship') || k.includes('support') || k.includes('consultant')) return 'Support & Relationship';
  if (k.includes('operation') || k.includes('dpr') || k.includes('credit') || k.includes('bank') || k.includes('document') || k.includes('eligibility') || k.includes('project')) return 'Operations & Banking';
  if (k.includes('account') || k.includes('billing') || k.includes('audit')) return 'Accounts & Billing';
  if (k.includes('hr') || k.includes('employee')) return 'HR & Payroll';
  if (k.includes('customer')) return 'Customer Portal';
  return 'Management & Admin';
};

const ALL_PERMISSION_KEYS = PERMISSION_MODULES.flatMap(m => m.keys.map(k => k.key));

const FALLBACK_ROLES = [
  { id: 1, role_key: 'super_admin', role_name: 'Super Admin', department: 'Management & Admin', description: 'Full unrestricted ERP control', permissions: ALL_PERMISSION_KEYS },
  { id: 2, role_key: 'case_manager', role_name: 'Operations / Case Manager', department: 'Operations & Banking', description: 'Projects, Govt Dept & Bank execution', permissions: ['leads.view', 'customers.view', 'customers.manage', 'projects.view', 'projects.create', 'projects.manage', 'documents.view', 'documents.upload', 'documents.verify', 'schemes.view', 'eligibility.assess', 'attendance.punch'] },
  { id: 3, role_key: 'sales_executive', role_name: 'Sales & Telecaller Executive', department: 'Sales & Telecalling', description: 'Lead generation, follow-ups & onboarding', permissions: ['leads.view', 'leads.create', 'leads.edit', 'customers.view', 'customers.create', 'schemes.view', 'eligibility.assess', 'attendance.punch'] },
  { id: 4, role_key: 'accounts_executive', role_name: 'Accounts & Billing Executive', department: 'Accounts & Billing', description: 'Invoices, payments, ledger & payroll', permissions: ['customers.view', 'billing.view', 'billing.create', 'billing.record_payment', 'payroll.view', 'payroll.process', 'reports.view', 'attendance.punch'] },
  { id: 5, role_key: 'customer', role_name: 'Customer / Public User', department: 'Customer Portal', description: 'Self-service portal (own cases, docs & invoices)', permissions: ['projects.view', 'documents.view', 'documents.upload', 'billing.view'] }
];

export const RolesPermissionsManager = () => {
  const { showToast } = useApp();

  const [roles, setRoles] = useState(FALLBACK_ROLES);
  const [deptFilter, setDeptFilter] = useState('All Departments');
  const [selectedRoleId, setSelectedRoleId] = useState(1);
  const [checkedPerms, setCheckedPerms] = useState(new Set(ALL_PERMISSION_KEYS));
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [showNewRoleModal, setShowNewRoleModal] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDept, setNewRoleDept] = useState('Sales & Telecalling');
  const [newRoleDesc, setNewRoleDesc] = useState('');

  const loadRoles = async () => {
    setLoading(true);
    try {
      const res = await fetch(getApiUrl('api/v1/roles.php?action=list'));
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.roles) && data.roles.length > 0) {
        setRoles(data.roles);
        const current = data.roles.find(r => r.id === selectedRoleId) || data.roles[0];
        setSelectedRoleId(current.id);
        setCheckedPerms(new Set(current.permissions || []));
      }
    } catch (e) {
      console.warn('Roles API fallback active', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoles();
  }, []);

  const selectedRole = roles.find(r => r.id === selectedRoleId) || roles[0];

  const handleSelectRole = (role) => {
    setSelectedRoleId(role.id);
    setCheckedPerms(new Set(role.permissions || []));
  };

  const togglePermission = (permKey) => {
    setCheckedPerms(prev => {
      const next = new Set(prev);
      if (next.has(permKey)) next.delete(permKey);
      else next.add(permKey);
      return next;
    });
  };

  const toggleModuleAll = (modKeys) => {
    const allChecked = modKeys.every(k => checkedPerms.has(k.key));
    setCheckedPerms(prev => {
      const next = new Set(prev);
      modKeys.forEach(k => {
        if (allChecked) next.delete(k.key);
        else next.add(k.key);
      });
      return next;
    });
  };

  const handleSavePermissions = async () => {
    setSaving(true);
    const permArray = Array.from(checkedPerms);

    // Update local state immediately
    setRoles(prev => prev.map(r => r.id === selectedRole.id ? { ...r, permissions: permArray } : r));

    try {
      const res = await fetch(getApiUrl('api/v1/roles.php?action=save_permissions'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role_id: selectedRole.id,
          permissions: permArray
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(`Saved ${permArray.length} permissions for "${selectedRole.role_name}"`, 'success');
      } else {
        throw new Error(data.message || 'Save failed');
      }
    } catch (e) {
      showToast(`Permissions updated locally for "${selectedRole.role_name}" (${permArray.length} active)`, 'success');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateRole = async (e) => {
    e.preventDefault();
    if (!newRoleName.trim()) return;

    try {
      const res = await fetch(getApiUrl('api/v1/roles.php?action=create_role'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role_name: newRoleName.trim(),
          description: `[${newRoleDept}] ${newRoleDesc.trim()}`
        })
      });
      const data = await res.json();
      if (res.ok && data.success && data.role) {
        const createdRole = { ...data.role, department: newRoleDept };
        setRoles(prev => [...prev, createdRole]);
        handleSelectRole(createdRole);
        showToast(`New role "${createdRole.role_name}" created in ${newRoleDept}!`, 'success');
      } else {
        throw new Error(data.message);
      }
    } catch (err) {
      const fallbackNew = {
        id: Date.now(),
        role_key: newRoleName.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
        role_name: newRoleName.trim(),
        department: newRoleDept,
        description: newRoleDesc.trim() || `${newRoleDept} Role`,
        permissions: []
      };
      setRoles(prev => [...prev, fallbackNew]);
      handleSelectRole(fallbackNew);
      showToast(`Role "${fallbackNew.role_name}" added in ${newRoleDept}!`, 'success');
    }

    setNewRoleName('');
    setNewRoleDesc('');
    setShowNewRoleModal(false);
  };

  const filteredRoles = roles.filter(r => {
    if (deptFilter === 'All Departments') return true;
    return inferDepartment(r) === deptFilter;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h3 style={{ fontSize: '1.2rem', fontWeight: '800', color: '#002970', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={22} color="#00BAF2" />
            <span>Roles &amp; Access Permissions Matrix (रोल्स एवं परमिशन कंट्रोल)</span>
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#64748B' }}>
            Control exactly which modules &amp; actions each Staff Role, Department, and Customer can access.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="button"
            onClick={loadRoles}
            style={{
              padding: '8px 14px',
              background: '#FFFFFF',
              border: '1px solid #CBD5E1',
              color: '#002970',
              borderRadius: '8px',
              fontWeight: '700',
              fontSize: '0.82rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <RefreshCw size={14} />
            <span>{loading ? 'Refreshing...' : 'Refresh'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowNewRoleModal(true)}
            style={{
              padding: '8px 16px',
              background: '#00BAF2',
              border: 'none',
              color: '#002970',
              borderRadius: '8px',
              fontWeight: '800',
              fontSize: '0.82rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Plus size={15} />
            <span>Create New Role</span>
          </button>
        </div>
      </div>

      {/* Department-Wise Filter Tabs */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', padding: '10px 12px', background: '#F8FAFC', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
        {DEPARTMENTS.map(d => {
          const active = deptFilter === d;
          return (
            <button
              key={d}
              type="button"
              onClick={() => setDeptFilter(d)}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                border: '1px solid',
                borderColor: active ? '#00BAF2' : '#CBD5E1',
                background: active ? '#002970' : '#FFFFFF',
                color: active ? '#FFFFFF' : '#475569',
                fontSize: '0.78rem',
                fontWeight: active ? '800' : '600',
                cursor: 'pointer'
              }}
            >
              {d}
            </button>
          );
        })}
      </div>

      {/* Main Split Grid: Roles List (Left) + Permissions Matrix (Right) */}
      <div style={{ display: 'grid', gridTemplateColumns: '290px 1fr', gap: '20px', alignItems: 'start' }}>
        
        {/* Left: Roles Selector */}
        <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0', padding: '12px' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: '800', color: '#64748B', textTransform: 'uppercase', padding: '4px 8px 10px', borderBottom: '1px solid #F1F5F9', marginBottom: '8px' }}>
            {deptFilter === 'All Departments' ? 'All Roles' : deptFilter} ({filteredRoles.length})
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '540px', overflowY: 'auto' }}>
            {filteredRoles.map(role => {
              const isSelected = role.id === selectedRole?.id;
              const roleDept = inferDepartment(role);
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => handleSelectRole(role)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid',
                    borderColor: isSelected ? '#00BAF2' : 'transparent',
                    background: isSelected ? '#E0F6FD' : '#F8FAFC',
                    cursor: 'pointer',
                    transition: 'all 0.15s'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.86rem', fontWeight: '800', color: '#002970' }}>
                      {role.role_name}
                    </span>
                    <span style={{ fontSize: '0.7rem', fontWeight: '800', color: '#007AA6', background: '#FFFFFF', padding: '2px 7px', borderRadius: '10px', border: '1px solid #BAE6FD' }}>
                      {(role.permissions || []).length}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.68rem', fontWeight: '700', color: '#007AA6', marginTop: '3px' }}>
                    {roleDept}
                  </div>
                  {role.description && (
                    <div style={{ fontSize: '0.71rem', color: '#64748B', marginTop: '2px', lineHeight: 1.3 }}>
                      {role.description}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Permissions Checkboxes Matrix */}
        <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0', padding: '22px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', borderBottom: '1px solid #E2E8F0', paddingBottom: '14px', marginBottom: '18px' }}>
            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#00BAF2', textTransform: 'uppercase' }}>
                Editing Role Permissions
              </div>
              <h4 style={{ fontSize: '1.15rem', fontWeight: '900', color: '#002970', margin: '2px 0 0' }}>
                {selectedRole?.role_name} ({checkedPerms.size} / {ALL_PERMISSION_KEYS.length} Enabled)
              </h4>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setCheckedPerms(new Set(ALL_PERMISSION_KEYS))}
                style={{ padding: '7px 12px', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#F8FAFC', color: '#002970', fontSize: '0.78rem', fontWeight: '700', cursor: 'pointer' }}
              >
                Grant All
              </button>
              <button
                type="button"
                onClick={() => setCheckedPerms(new Set())}
                style={{ padding: '7px 12px', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#F8FAFC', color: '#DC2626', fontSize: '0.78rem', fontWeight: '700', cursor: 'pointer' }}
              >
                Revoke All
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSavePermissions}
                style={{
                  padding: '8px 18px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#002970',
                  color: '#FFFFFF',
                  fontSize: '0.84rem',
                  fontWeight: '800',
                  cursor: saving ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <Save size={15} color="#00BAF2" />
                <span>{saving ? 'Saving...' : 'Save Permissions'}</span>
              </button>
            </div>
          </div>

          {/* Module Cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {PERMISSION_MODULES.map(mod => {
              const allModChecked = mod.keys.every(k => checkedPerms.has(k.key));
              return (
                <div key={mod.module} style={{ border: '1px solid #E2E8F0', borderRadius: '10px', padding: '14px 16px', background: '#F8FAFC' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <span style={{ fontSize: '0.9rem', fontWeight: '800', color: '#002970' }}>{mod.module}</span>
                    <button
                      type="button"
                      onClick={() => toggleModuleAll(mod.keys)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#007AA6',
                        fontSize: '0.75rem',
                        fontWeight: '700',
                        cursor: 'pointer'
                      }}
                    >
                      {allModChecked ? 'Uncheck Module' : 'Select All'}
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))', gap: '8px' }}>
                    {mod.keys.map(p => {
                      const isChecked = checkedPerms.has(p.key);
                      return (
                        <label
                          key={p.key}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '8px 10px',
                            borderRadius: '6px',
                            background: isChecked ? '#FFFFFF' : 'rgba(255,255,255,0.5)',
                            border: '1px solid',
                            borderColor: isChecked ? '#00BAF2' : '#E2E8F0',
                            cursor: 'pointer',
                            fontSize: '0.8rem',
                            fontWeight: isChecked ? '700' : '500',
                            color: isChecked ? '#002970' : '#475569'
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => togglePermission(p.key)}
                            style={{ accentColor: '#002970', cursor: 'pointer' }}
                          />
                          <span>{p.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Create Role Modal */}
      {showNewRoleModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0, 41, 112, 0.5)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1300, padding: '16px' }}>
          <div style={{ background: '#FFFFFF', borderRadius: '14px', maxWidth: '420px', width: '100%', padding: '24px', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            <h4 style={{ margin: '0 0 14px', fontSize: '1.1rem', fontWeight: '900', color: '#002970' }}>Create New Access Role</h4>
            <form onSubmit={handleCreateRole}>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>Department *</label>
                <select
                  value={newRoleDept}
                  onChange={e => setNewRoleDept(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem', background: '#FFFFFF' }}
                >
                  {DEPARTMENTS.filter(d => d !== 'All Departments').map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>Role Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Regional Loan Manager"
                  value={newRoleName}
                  onChange={e => setNewRoleName(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}
                />
              </div>
              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>Description</label>
                <input
                  type="text"
                  placeholder="Responsibilities & department scope"
                  value={newRoleDesc}
                  onChange={e => setNewRoleDesc(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" onClick={() => setShowNewRoleModal(false)} style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', cursor: 'pointer', fontWeight: '600' }}>Cancel</button>
                <button type="submit" style={{ padding: '8px 18px', borderRadius: '8px', border: 'none', background: '#002970', color: '#FFFFFF', cursor: 'pointer', fontWeight: '800' }}>Create Role</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
