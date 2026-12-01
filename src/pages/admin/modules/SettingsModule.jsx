import React, { useState, useEffect } from 'react';
import { useRouter, getApiUrl } from '../../../router/Router';
import { useApp } from '../../../context/AppContext';
import { RolesPermissionsManager } from '../components/RolesPermissionsManager';
import { 
  Settings, 
  Building2, 
  ShieldCheck, 
  Users, 
  Key, 
  Bell, 
  Database, 
  CheckCircle2, 
  Save, 
  ArrowLeft,
  CreditCard
} from 'lucide-react';

export const SettingsModule = () => {
  const { navigate } = useRouter();
  const { showToast } = useApp();

  const [activeTab, setActiveTab] = useState('company');

  const [companySettings, setCompanySettings] = useState(() => {
    try {
      const saved = localStorage.getItem('dus_company_settings');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {
      companyName: 'Digital Udyog Seva Consultancy Services',
      brandName: 'ConsultancyERP',
      supportPhone: '+91 800-889-4422',
      supportEmail: 'contact@digitaludyogseva.com',
      headOffice: 'Plot 42, Malviya Nagar Industrial Area, Jaipur, Rajasthan 302017',
      gstin: '08AABCA1234A1Z5',
      pan: 'AABCA1234A',
      isoCertified: 'ISO 9001:2015 Certified'
    };
  });

  const [branches, setBranches] = useState([
    { id: 1, name: 'Jaipur Head Office (Main)', code: 'BR-JPR-01', address: 'Plot 42, Malviya Nagar Industrial Area, Jaipur, Rajasthan 302017', status: 'Active' },
    { id: 2, name: 'Delhi NCR Advisory Desk', code: 'BR-DEL-02', address: 'Connaught Place, New Delhi 110001', status: 'Active' }
  ]);
  const [newBranchName, setNewBranchName] = useState('');
  const [newBranchAddress, setNewBranchAddress] = useState('');

  const [securityConfig, setSecurityConfig] = useState({
    enforce2FA: true,
    sessionTimeoutMins: 120,
    auditLogging: true,
    lastBackup: 'Today, Automatic Daily Snapshot'
  });

  const [phonepeConfig, setPhonepeConfig] = useState({
    api_version: 'v1',
    mode: 'production',
    merchant_id: '',
    salt_key: '',
    salt_index: '2',
    client_id: '',
    client_secret: '',
    client_version: '1',
    configured: false,
    secretMasked: ''
  });
  const [savingPhonepe, setSavingPhonepe] = useState(false);

  useEffect(() => {
    fetch(getApiUrl('api/v1/phonepe.php?action=get_config'))
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          setPhonepeConfig(prev => ({
            ...prev,
            api_version: d.api_version || 'v1',
            mode: d.mode || 'production',
            merchant_id: d.merchant_id || '',
            salt_index: d.salt_index || '2',
            client_id: d.client_id || '',
            client_version: d.client_version || '1',
            configured: Boolean(d.configured),
            secretMasked: d.secret_masked || ''
          }));
        }
      })
      .catch(() => {});
  }, []);

  const handleSavePhonepe = async (e) => {
    e.preventDefault();
    setSavingPhonepe(true);
    try {
      const res = await fetch(getApiUrl('api/v1/phonepe.php?action=save_config'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(phonepeConfig)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPhonepeConfig(prev => ({ ...prev, configured: Boolean(data.configured), salt_key: '', client_secret: '' }));
        showToast(`PhonePe ${data.api_version || ''} Gateway Credentials saved on server!`, 'success');
      } else {
        throw new Error(data.message || 'Save failed');
      }
    } catch (err) {
      showToast(err.message || 'Error saving PhonePe config', 'error');
    } finally {
      setSavingPhonepe(false);
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    try {
      localStorage.setItem('dus_company_settings', JSON.stringify(companySettings));
    } catch (err) {}
    showToast('Enterprise settings saved successfully', 'success');
  };

  const handleAddBranch = (e) => {
    e.preventDefault();
    if (!newBranchName.trim()) return;
    const br = {
      id: Date.now(),
      name: newBranchName.trim(),
      code: `BR-${Math.floor(100 + Math.random() * 900)}`,
      address: newBranchAddress.trim() || 'Regional Office',
      status: 'Active'
    };
    setBranches([...branches, br]);
    setNewBranchName('');
    setNewBranchAddress('');
    showToast(`Branch "${br.name}" added!`, 'success');
  };

  const handleDownloadBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      companySettings,
      branches,
      securityConfig
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dus_settings_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setSecurityConfig(prev => ({ ...prev, lastBackup: new Date().toLocaleString() }));
    showToast('System backup JSON downloaded & snapshot timestamp updated!', 'success');
  };

  return (
    <div>
      <div className="paytm-page-header">
        <div>
          <h1 className="paytm-page-title">Enterprise System Settings</h1>
          <p className="paytm-page-subtitle">
            Company profile, office branches, roles &amp; permissions, automated notifications and backup rules
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: '24px' }}>
        {/* Navigation */}
        <div className="paytm-card" style={{ padding: '12px' }}>
          {[
            { id: 'company', label: 'Company Profile', icon: Building2 },
            { id: 'roles', label: 'Roles & Permissions', icon: ShieldCheck },
            { id: 'phonepe', label: 'PhonePe Gateway', icon: CreditCard },
            { id: 'branches', label: 'Office Branches', icon: Users },
            { id: 'backup', label: 'Backup & Security', icon: Database }
          ].map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <div
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '0.88rem',
                  fontWeight: active ? '700' : '500',
                  color: active ? '#008BCB' : '#475569',
                  background: active ? '#E0F6FD' : 'transparent',
                  marginBottom: '4px'
                }}
              >
                <Icon size={16} />
                <span>{tab.label}</span>
              </div>
            );
          })}
        </div>

        {/* Content Panel */}
        <div className="paytm-card">
          {activeTab === 'roles' && <RolesPermissionsManager />}

          {activeTab === 'phonepe' && (
            <form onSubmit={handleSavePhonepe}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: '800', color: '#002970', margin: 0 }}>
                    PhonePe Payment Gateway Configuration (v1 &amp; v2)
                  </h3>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#64748B' }}>
                    Supports both PhonePe v1 (Merchant ID + API Key + Key Index) and v2 (Client ID + Client Secret).
                  </p>
                </div>
                <span style={{ fontSize: '0.75rem', fontWeight: '800', padding: '4px 10px', borderRadius: '12px', background: phonepeConfig.configured ? '#DCFCE7' : '#FEF3C7', color: phonepeConfig.configured ? '#16A34A' : '#B45309' }}>
                  {phonepeConfig.configured ? '✓ Gateway Configured' : 'Pending API Keys'}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', color: '#1E293B', marginBottom: '6px' }}>API Version</label>
                  <select value={phonepeConfig.api_version} onChange={e => setPhonepeConfig({ ...phonepeConfig, api_version: e.target.value })} style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#fff' }}>
                    <option value="v1">PhonePe v1 (Merchant ID + API Key + Key Index)</option>
                    <option value="v2">PhonePe v2 (OAuth2 Client ID + Client Secret)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', color: '#1E293B', marginBottom: '6px' }}>Environment Mode</label>
                  <select value={phonepeConfig.mode} onChange={e => setPhonepeConfig({ ...phonepeConfig, mode: e.target.value })} style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#fff' }}>
                    <option value="production">Production (Live Payments)</option>
                    <option value="sandbox">Sandbox / UAT Testing</option>
                  </select>
                </div>

                {phonepeConfig.api_version === 'v1' ? (
                  <>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', color: '#1E293B', marginBottom: '6px' }}>Merchant ID *</label>
                      <input type="text" required value={phonepeConfig.merchant_id} onChange={e => setPhonepeConfig({ ...phonepeConfig, merchant_id: e.target.value })} placeholder="e.g. DIGITALUDYOGONLINE" style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', color: '#1E293B', marginBottom: '6px' }}>Key Index (Salt Index) *</label>
                      <input type="text" required value={phonepeConfig.salt_index} onChange={e => setPhonepeConfig({ ...phonepeConfig, salt_index: e.target.value })} placeholder="2" style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
                    </div>

                    <div style={{ gridColumn: 'span 2' }}>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', color: '#1E293B', marginBottom: '6px' }}>
                        API Key (Salt Key) * {phonepeConfig.secretMasked && <span style={{ color: '#16A34A', fontSize: '0.75rem' }}>(Saved: {phonepeConfig.secretMasked})</span>}
                      </label>
                      <input type="password" value={phonepeConfig.salt_key} onChange={e => setPhonepeConfig({ ...phonepeConfig, salt_key: e.target.value })} placeholder="578e3db7-a6c3-444b-8a32-4b80766f80a4" style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', color: '#1E293B', marginBottom: '6px' }}>Client ID *</label>
                      <input type="text" required value={phonepeConfig.client_id} onChange={e => setPhonepeConfig({ ...phonepeConfig, client_id: e.target.value })} placeholder="e.g. SU250..." style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', color: '#1E293B', marginBottom: '6px' }}>Client Version</label>
                      <input type="text" value={phonepeConfig.client_version} onChange={e => setPhonepeConfig({ ...phonepeConfig, client_version: e.target.value })} placeholder="1" style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
                    </div>

                    <div style={{ gridColumn: 'span 2' }}>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', color: '#1E293B', marginBottom: '6px' }}>
                        Client Secret * {phonepeConfig.secretMasked && <span style={{ color: '#16A34A', fontSize: '0.75rem' }}>(Saved: {phonepeConfig.secretMasked})</span>}
                      </label>
                      <input type="password" value={phonepeConfig.client_secret} onChange={e => setPhonepeConfig({ ...phonepeConfig, client_secret: e.target.value })} placeholder="Enter Client Secret" style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
                    </div>
                  </>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" disabled={savingPhonepe} className="paytm-btn paytm-btn-primary" style={{ fontWeight: '700', padding: '10px 22px' }}>
                  <Save size={16} />
                  <span>{savingPhonepe ? 'Saving...' : 'Save PhonePe Credentials'}</span>
                </button>
              </div>
            </form>
          )}

          {activeTab === 'branches' && (
            <div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: '800', color: '#002970', marginBottom: '16px' }}>
                Office Branches &amp; Regional Centers ({branches.length})
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
                {branches.map(br => (
                  <div key={br.id} style={{ padding: '14px 16px', background: '#F8FAFC', borderRadius: '10px', border: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                    <div>
                      <div style={{ fontWeight: '800', color: '#002970', fontSize: '0.92rem' }}>{br.name} ({br.code})</div>
                      <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '2px' }}>{br.address}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setBranches(prev => prev.map(b => b.id === br.id ? { ...b, status: b.status === 'Active' ? 'Inactive' : 'Active' } : b));
                        showToast(`Updated status for ${br.name}`, 'info');
                      }}
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: '800',
                        color: br.status === 'Active' ? '#16A34A' : '#DC2626',
                        background: br.status === 'Active' ? '#DCFCE7' : '#FEE2E2',
                        padding: '5px 12px',
                        borderRadius: '12px',
                        border: 'none',
                        cursor: 'pointer'
                      }}
                    >
                      {br.status} (Click to Toggle)
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddBranch} style={{ background: '#F0F9FF', padding: '16px', borderRadius: '10px', border: '1px solid #BAE6FD' }}>
                <div style={{ fontSize: '0.84rem', fontWeight: '800', color: '#002970', marginBottom: '10px' }}>
                  + Add New Branch Office
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr auto', gap: '10px', alignItems: 'center' }}>
                  <input
                    type="text"
                    required
                    placeholder="Branch Name (e.g. Udaipur Branch)"
                    value={newBranchName}
                    onChange={e => setNewBranchName(e.target.value)}
                    style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.84rem' }}
                  />
                  <input
                    type="text"
                    placeholder="Full Address"
                    value={newBranchAddress}
                    onChange={e => setNewBranchAddress(e.target.value)}
                    style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.84rem' }}
                  />
                  <button type="submit" className="paytm-btn paytm-btn-primary" style={{ padding: '9px 16px', fontWeight: '700' }}>
                    Add Branch
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'backup' && (
            <div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: '800', color: '#002970', marginBottom: '14px' }}>
                Database Backup &amp; Security Controls
              </h3>
              <p style={{ fontSize: '0.86rem', color: '#64748B', marginBottom: '16px' }}>
                All production MySQL records (Leads, Customers, Projects, Employees, Invoices &amp; Role Permissions) are backed up with 256-bit SSL protection. Last Snapshot: <strong>{securityConfig.lastBackup}</strong>
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '18px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', background: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0', cursor: 'pointer', fontSize: '0.86rem', fontWeight: '600' }}>
                  <input
                    type="checkbox"
                    checked={securityConfig.enforce2FA}
                    onChange={e => {
                      setSecurityConfig({ ...securityConfig, enforce2FA: e.target.checked });
                      showToast('Security policy updated', 'success');
                    }}
                  />
                  <span>Enforce Session Token Verification &amp; Role-Based Access Control (RBAC)</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', background: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0', cursor: 'pointer', fontSize: '0.86rem', fontWeight: '600' }}>
                  <input
                    type="checkbox"
                    checked={securityConfig.auditLogging}
                    onChange={e => {
                      setSecurityConfig({ ...securityConfig, auditLogging: e.target.checked });
                      showToast('Audit logging updated', 'success');
                    }}
                  />
                  <span>Record All Login Attempts &amp; Permission Changes in Audit Trail</span>
                </label>
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="button"
                  onClick={handleDownloadBackup}
                  className="paytm-btn paytm-btn-primary"
                  style={{ fontWeight: '700' }}
                >
                  <Database size={16} />
                  <span>Download Snapshot &amp; Trigger Backup</span>
                </button>
              </div>
            </div>
          )}

          {activeTab === 'company' && (
            <form onSubmit={handleSave}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: '800', color: '#002970', marginBottom: '18px' }}>
              Company Legal Entity &amp; Advisory Branding
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px', marginBottom: '20px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', color: '#1E293B', marginBottom: '6px' }}>
                  Registered Entity Name
                </label>
                <input 
                  type="text"
                  value={companySettings.companyName}
                  onChange={e => setCompanySettings({ ...companySettings, companyName: e.target.value })}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', outline: 'none' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', color: '#1E293B', marginBottom: '6px' }}>
                  Platform Tagline / Brand
                </label>
                <input 
                  type="text"
                  value={companySettings.brandName}
                  onChange={e => setCompanySettings({ ...companySettings, brandName: e.target.value })}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', outline: 'none' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', color: '#1E293B', marginBottom: '6px' }}>
                  Toll-Free Support Line
                </label>
                <input 
                  type="text"
                  value={companySettings.supportPhone}
                  onChange={e => setCompanySettings({ ...companySettings, supportPhone: e.target.value })}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', outline: 'none' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', color: '#1E293B', marginBottom: '6px' }}>
                  Consultancy GSTIN
                </label>
                <input 
                  type="text"
                  value={companySettings.gstin}
                  onChange={e => setCompanySettings({ ...companySettings, gstin: e.target.value })}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', outline: 'none' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', borderTop: '1px solid #E2E8F0', paddingTop: '16px' }}>
              <button 
                type="submit" 
                className="paytm-btn paytm-btn-primary"
                style={{ fontWeight: '700', padding: '10px 22px' }}
              >
                <Save size={16} />
                <span>Save System Settings</span>
              </button>
            </div>
          </form>
          )}
        </div>
      </div>
    </div>
  );
};
