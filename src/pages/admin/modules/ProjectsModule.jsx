import React, { useState } from 'react';
import { useRouter } from '../../../router/Router';
import { useApp } from '../../../context/AppContext';
import { 
  Briefcase, 
  Search, 
  Filter, 
  Plus, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Building2, 
  IndianRupee, 
  ChevronRight, 
  ArrowLeft,
  FileText,
  ShieldCheck,
  Send,
  Upload,
  UserCheck,
  Landmark,
  Layers
} from 'lucide-react';

// 4-Stage Consultancy Workflow Definitions (per client specification)
const STAGE_OPTIONS = [
  {
    id: 1,
    key: 'DUS_OFFICE',
    label: '1. Digital Udyog Seva (Office Prep)',
    shortLabel: 'Digital Udyog Seva',
    color: '#007AA6',
    subStatuses: [
      'File Prep & DPR In Progress',
      'Hold: Customer Documents Pending',
      'Hold: Customer Payment Pending',
      'Hold: Customer Not Responding / Support Pending',
      'QA Approved — Ready for Dept Submission'
    ]
  },
  {
    id: 2,
    key: 'GOVT_DEPT',
    label: '2. Government Department',
    shortLabel: 'Govt Department',
    color: '#7C3AED',
    subStatuses: [
      'Submitted to Department',
      'Department Query Raised',
      'Department Objection Raised',
      'Interview Scheduled / Pending',
      'Rejected by Department',
      'Approved & Forwarded to Bank'
    ]
  },
  {
    id: 3,
    key: 'BANK_PROCESS',
    label: '3. Bank Underwriting & Sanction',
    shortLabel: 'Bank Processing',
    color: '#D97706',
    subStatuses: [
      'Received by Bank Branch',
      'Bank Visit / Field Inspection Pending',
      'Bank Query Raised',
      'Bank Objection Raised',
      'Rejected in CIBIL',
      'Rejected by Bank',
      'Loan Sanctioned & Disbursed'
    ]
  },
  {
    id: 4,
    key: 'SUBSIDY_CLAIM',
    label: '4. Subsidy Claim & Closure',
    shortLabel: 'Subsidy Claim',
    color: '#16A34A',
    subStatuses: [
      'Subsidy Claim Submitted to Dept',
      'Subsidy Claimed (Lock-in / TDR Active)',
      'Subsidy Credited & Project Closed'
    ]
  }
];

const GOVT_DEPARTMENTS = [
  'KVIC (Khadi & Village Industries)',
  'KVIB (State Khadi Board)',
  'DIC / Udyog Bhawan',
  'Agriculture / Horticulture Dept',
  'MoFPI (Food Processing)',
  'SIDBI / CGTMSE',
  'IT / Software / Custom Dept'
];

const PROJECT_TYPES = [
  'Govt Loan & Subsidy',
  'Software / IT Setup',
  'Call Center / BPO Setup',
  'Company & Tax Compliance',
  'Website & Digital Services'
];

export const ProjectsModule = () => {
  const { currentPath, navigate, matchPath } = useRouter();
  const { showToast } = useApp();

  const isCreateRoute = currentPath === '/admin/projects/create';
  const editMatch = matchPath('/admin/projects/:id/edit');
  const detailMatch = !isCreateRoute && !editMatch ? matchPath('/admin/projects/:id') : null;

  const [projectsList, setProjectsList] = useState([
    {
      id: 1,
      code: 'PRJ-1024',
      name: 'Amit Enterprises - PMEGP Expansion',
      customer: 'Amit Enterprises',
      projectType: 'Govt Loan & Subsidy',
      scheme: 'PMEGP Subsidy Loan',
      govtDepartment: 'KVIC (Khadi & Village Industries)',
      loanAmount: 2500000,
      sanctioned: 0,
      stageNum: 3,
      currentStage: '3. Bank Underwriting & Sanction',
      subStatus: 'Bank Query Raised',
      progress: 70,
      status: 'In Progress',
      internalDesk: 'Operations',
      assignedTo: 'CA Rajesh Verma',
      targetBank: 'State Bank of India (SBI)',
      startDate: '2026-10-15',
      deadline: '2026-12-15'
    },
    {
      id: 2,
      code: 'PRJ-1025',
      name: 'Sharma Industries - IT & Call Center Setup',
      customer: 'Sharma Industries',
      projectType: 'Call Center / BPO Setup',
      scheme: 'MUDRA Tarun + IT Setup',
      govtDepartment: 'DIC / Udyog Bhawan',
      loanAmount: 1500000,
      sanctioned: 1500000,
      stageNum: 4,
      currentStage: '4. Subsidy Claim & Closure',
      subStatus: 'Subsidy Claim Submitted to Dept',
      progress: 90,
      status: 'Verification',
      internalDesk: 'Support',
      assignedTo: 'Neha Sharma',
      targetBank: 'Bank of Baroda',
      startDate: '2026-10-02',
      deadline: '2026-11-30'
    },
    {
      id: 3,
      code: 'PRJ-1026',
      name: 'ABC Manufacturing - State Subsidy & DPR',
      customer: 'ABC Manufacturing Pvt Ltd',
      projectType: 'Govt Loan & Subsidy',
      scheme: 'RIPS State Industrial Subsidy',
      govtDepartment: 'DIC / Udyog Bhawan',
      loanAmount: 4500000,
      sanctioned: 0,
      stageNum: 1,
      currentStage: '1. Digital Udyog Seva (Office Prep)',
      subStatus: 'Hold: Customer Documents Pending',
      progress: 25,
      status: 'Pending',
      internalDesk: 'Support',
      assignedTo: 'Pooja Sharma (Support)',
      targetBank: 'HDFC Bank',
      startDate: '2026-11-01',
      deadline: '2026-12-30'
    },
    {
      id: 4,
      code: 'PRJ-1027',
      name: 'Goyal Agro - Food Processing (PMFME)',
      customer: 'Goyal Agro Tech',
      projectType: 'Govt Loan & Subsidy',
      scheme: 'PMFME Agro Processing',
      govtDepartment: 'MoFPI (Food Processing)',
      loanAmount: 2000000,
      sanctioned: 1800000,
      stageNum: 2,
      currentStage: '2. Government Department',
      subStatus: 'Interview Scheduled / Pending',
      progress: 50,
      status: 'In Progress',
      internalDesk: 'Operations',
      assignedTo: 'Virendra Singh',
      targetBank: 'Punjab National Bank',
      startDate: '2026-09-10',
      deadline: '2026-11-28'
    }
  ]);

  const [searchTerm, setSearchTerm] = useState('');
  const [stageFilter, setStageFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');

  // -------------------------------------------------------------
  // VIEW: CREATE PROJECT (/admin/projects/create)
  // -------------------------------------------------------------
  if (isCreateRoute) {
    return (
      <CreateProjectView 
        onCancel={() => navigate('/admin/projects')}
        onSave={(newProj) => {
          const stageObj = STAGE_OPTIONS.find(s => s.id === Number(newProj.stageNum)) || STAGE_OPTIONS[0];
          const item = {
            id: Date.now(),
            code: `PRJ-${Date.now().toString().slice(-4)}`,
            currentStage: stageObj.label,
            progress: stageObj.id * 25,
            sanctioned: 0,
            status: 'In Progress',
            startDate: new Date().toISOString().split('T')[0],
            ...newProj
          };
          setProjectsList([item, ...projectsList]);
          showToast(`Project ${newProj.name} created successfully`, 'success');
          navigate('/admin/projects');
        }}
      />
    );
  }

  // -------------------------------------------------------------
  // VIEW: EDIT PROJECT (/admin/projects/:id/edit)
  // -------------------------------------------------------------
  if (editMatch) {
    const editId = editMatch.params.id;
    const existing = projectsList.find(p => String(p.id) === String(editId)) || projectsList[0];
    return (
      <EditProjectView 
        project={existing}
        onCancel={() => navigate(`/admin/projects/${editId}`)}
        onSave={(updated) => {
          const stageObj = STAGE_OPTIONS.find(s => s.id === Number(updated.stageNum)) || STAGE_OPTIONS[0];
          setProjectsList(prev => prev.map(p => String(p.id) === String(editId) ? {
            ...p,
            ...updated,
            currentStage: stageObj.label,
            progress: updated.stageNum === 4 && updated.subStatus.includes('Closed') ? 100 : updated.stageNum * 22
          } : p));
          showToast(`Project ${updated.name || existing.name} updated successfully`, 'success');
          navigate(`/admin/projects/${editId}`);
        }}
      />
    );
  }

  // -------------------------------------------------------------
  // VIEW: PROJECT WORKSPACE DETAILS (/admin/projects/:id)
  // -------------------------------------------------------------
  if (detailMatch) {
    const projId = detailMatch.params.id;
    const project = projectsList.find(p => String(p.id) === String(projId)) || projectsList[0];
    const currentStageObj = STAGE_OPTIONS.find(s => s.id === project.stageNum) || STAGE_OPTIONS[0];

    const handleUpdateStageAndSub = (newStageNum, newSubStatus, newDept, newDesk, newAuth) => {
      const stg = STAGE_OPTIONS.find(s => s.id === Number(newStageNum)) || STAGE_OPTIONS[0];
      const newProgress = stg.id === 4 && newSubStatus.includes('Closed') ? 100 : Math.min(95, stg.id * 22 + 5);
      setProjectsList(prev => prev.map(p => String(p.id) === String(project.id) ? {
        ...p,
        stageNum: stg.id,
        currentStage: stg.label,
        subStatus: newSubStatus,
        govtDepartment: newDept || p.govtDepartment,
        internalDesk: newDesk || p.internalDesk,
        assignedTo: newAuth || p.assignedTo,
        progress: newProgress,
        status: newSubStatus.includes('Hold') ? 'Pending' : newSubStatus.includes('Rejected') ? 'On Hold / Rejected' : 'In Progress'
      } : p));
      showToast(`Updated: ${stg.shortLabel} → ${newSubStatus}`, 'success');
    };

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button 
              type="button"
              onClick={() => navigate('/admin/projects')}
              className="paytm-btn paytm-btn-outline paytm-btn-sm"
            >
              <ArrowLeft size={16} />
              <span>Back to Projects</span>
            </button>
            <div>
              <h2 style={{ fontSize: '1.4rem', fontWeight: '800', color: '#002970', margin: 0 }}>
                {project.name}
              </h2>
              <span style={{ fontSize: '0.85rem', color: '#64748B' }}>
                {project.code} • {project.projectType} • Customer: <strong>{project.customer}</strong> • Dept: <strong>{project.govtDepartment}</strong>
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button 
              type="button"
              onClick={() => navigate(`/admin/projects/${project.id}/edit`)}
              className="paytm-btn paytm-btn-outline paytm-btn-sm"
              style={{ color: '#002970', borderColor: '#CBD5E1' }}
            >
              Edit Project
            </button>
          </div>
        </div>

        {/* Project KPI Summary */}
        <div className="paytm-card" style={{ padding: '20px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
            <div>
              <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: '700' }}>PROJECT VALUE / LOAN</div>
              <div style={{ fontSize: '1.25rem', fontWeight: '800', color: '#002970', marginTop: '4px' }}>
                ₹{project.loanAmount.toLocaleString('en-IN')}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: '700' }}>CURRENT STAGE</div>
              <div style={{ fontSize: '0.95rem', fontWeight: '800', color: currentStageObj.color, marginTop: '4px' }}>
                {project.currentStage}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: '700' }}>LIVE STATUS / REASON</div>
              <div style={{ fontSize: '0.92rem', fontWeight: '800', color: project.subStatus.includes('Hold') || project.subStatus.includes('Rejected') ? '#DC2626' : '#008BCB', marginTop: '4px' }}>
                {project.subStatus}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: '700' }}>RESPONSIBLE DESK &amp; PERSON</div>
              <div style={{ fontSize: '0.92rem', fontWeight: '800', color: '#002970', marginTop: '4px' }}>
                {project.internalDesk} • {project.assignedTo}
              </div>
            </div>
          </div>
        </div>

        {/* 4-Stage Interactive Execution Controller */}
        <div className="paytm-card">
          <h3 style={{ fontSize: '1.1rem', fontWeight: '800', color: '#002970', marginBottom: '16px' }}>
            4-Stage Project Tracking &amp; Status Update (DUS ➔ Govt Dept ➔ Bank ➔ Subsidy)
          </h3>

          {/* 4 Stage Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px', marginBottom: '22px' }}>
            {STAGE_OPTIONS.map((stg) => {
              const isCompleted = stg.id < project.stageNum;
              const isCurrent = stg.id === project.stageNum;

              return (
                <div 
                  key={stg.id}
                  onClick={() => handleUpdateStageAndSub(stg.id, stg.subStatuses[0], project.govtDepartment, project.internalDesk, project.assignedTo)}
                  style={{
                    padding: '16px',
                    borderRadius: '12px',
                    background: isCurrent ? '#E0F6FD' : isCompleted ? '#F0FDF4' : '#F8FAFC',
                    border: '2px solid',
                    borderColor: isCurrent ? '#00BAF2' : isCompleted ? '#86EFAC' : '#E2E8F0',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <span style={{ fontSize: '0.72rem', fontWeight: '800', color: isCurrent ? '#007AA6' : isCompleted ? '#16A34A' : '#64748B', textTransform: 'uppercase' }}>
                      {isCompleted ? '✓ Completed' : isCurrent ? '● Active Stage' : `Stage ${stg.id}`}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.95rem', fontWeight: '800', color: '#002970', marginBottom: '6px' }}>
                    {stg.label}
                  </div>
                  {isCurrent && (
                    <div style={{ fontSize: '0.78rem', fontWeight: '700', color: '#002970', background: '#FFFFFF', padding: '5px 8px', borderRadius: '6px', border: '1px solid #BAE6FD' }}>
                      Status: {project.subStatus}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Sub-Status, Department & Authority Control Panel */}
          <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '18px' }}>
            <div style={{ fontSize: '0.86rem', fontWeight: '800', color: '#002970', marginBottom: '12px' }}>
              Update Stage Sub-Status / Hold Reason / Authority Handover:
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  Current Sub-Status / Reason
                </label>
                <select
                  value={project.subStatus}
                  onChange={(e) => handleUpdateStageAndSub(project.stageNum, e.target.value, project.govtDepartment, project.internalDesk, project.assignedTo)}
                  style={{ width: '100%', padding: '9px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.84rem', background: '#FFFFFF' }}
                >
                  {currentStageObj.subStatuses.map(sub => (
                    <option key={sub} value={sub}>{sub}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  Concerned Govt Department
                </label>
                <select
                  value={project.govtDepartment}
                  onChange={(e) => handleUpdateStageAndSub(project.stageNum, project.subStatus, e.target.value, project.internalDesk, project.assignedTo)}
                  style={{ width: '100%', padding: '9px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.84rem', background: '#FFFFFF' }}
                >
                  {GOVT_DEPARTMENTS.map(dept => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  Internal Desk (Sales / Support / Operations)
                </label>
                <select
                  value={project.internalDesk}
                  onChange={(e) => handleUpdateStageAndSub(project.stageNum, project.subStatus, project.govtDepartment, e.target.value, project.assignedTo)}
                  style={{ width: '100%', padding: '9px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.84rem', background: '#FFFFFF' }}
                >
                  <option value="Sales">Sales Desk (Onboarding)</option>
                  <option value="Support">Support Desk (Customer Follow-up)</option>
                  <option value="Operations">Operations Desk (File &amp; Dept Execution)</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  Authority Person
                </label>
                <input
                  type="text"
                  value={project.assignedTo}
                  onChange={(e) => handleUpdateStageAndSub(project.stageNum, project.subStatus, project.govtDepartment, project.internalDesk, e.target.value)}
                  style={{ width: '100%', padding: '9px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.84rem', background: '#FFFFFF' }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // VIEW 2: MAIN PROJECTS LIST (/admin/projects)
  // -------------------------------------------------------------
  const filteredProjects = projectsList.filter(p => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = p.name.toLowerCase().includes(term) || p.code.toLowerCase().includes(term) || p.customer.toLowerCase().includes(term);
    const matchesStage = stageFilter === 'All' || String(p.stageNum) === stageFilter;
    const matchesType = typeFilter === 'All' || p.projectType === typeFilter;
    return matchesSearch && matchesStage && matchesType;
  });

  return (
    <div>
      <div className="paytm-page-header">
        <div>
          <h1 className="paytm-page-title">Multi-Project Execution &amp; Lifecycle Tracker</h1>
          <p className="paytm-page-subtitle">
            Track Govt Loans, IT/Software, Call Center &amp; Compliance projects across DUS Office ➔ Govt Dept ➔ Bank ➔ Subsidy Claim
          </p>
        </div>
        <button 
          type="button"
          onClick={() => navigate('/admin/projects/create')}
          className="paytm-btn paytm-btn-primary"
          style={{ fontWeight: '700' }}
        >
          <Plus size={18} />
          <span>New Project</span>
        </button>
      </div>

      {/* Stage KPI Cards */}
      <div className="paytm-kpi-grid" style={{ marginBottom: '20px' }}>
        {STAGE_OPTIONS.map(stg => (
          <div
            key={stg.id}
            onClick={() => setStageFilter(stageFilter === String(stg.id) ? 'All' : String(stg.id))}
            className="paytm-kpi-card"
            style={{ cursor: 'pointer', borderColor: stageFilter === String(stg.id) ? '#00BAF2' : undefined }}
          >
            <span className="paytm-kpi-label">{stg.shortLabel}</span>
            <div className="paytm-kpi-value" style={{ color: stg.color }}>
              {projectsList.filter(p => p.stageNum === stg.id).length}
            </div>
            <span style={{ fontSize: '0.72rem', color: '#64748B' }}>Stage {stg.id} Active Files</span>
          </div>
        ))}
      </div>

      {/* Search & Filter */}
      <div className="paytm-card" style={{ padding: '16px 20px', marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: '#F1F5F9', padding: '8px 14px', borderRadius: '8px', width: '300px' }}>
            <Search size={16} color="#64748B" />
            <input 
              type="text" 
              placeholder="Search project, ID, or customer..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              style={{ border: 'none', background: 'transparent', width: '100%', outline: 'none', fontSize: '0.88rem' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              style={{ padding: '6px 12px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '0.8rem', fontWeight: '600' }}
            >
              <option value="All">All Project Types</option>
              {PROJECT_TYPES.map(pt => (
                <option key={pt} value={pt}>{pt}</option>
              ))}
            </select>

            {['All', '1', '2', '3', '4'].map(st => (
              <button
                key={st}
                type="button"
                onClick={() => setStageFilter(st)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '6px',
                  border: '1px solid',
                  borderColor: stageFilter === st ? '#00BAF2' : '#E2E8F0',
                  background: stageFilter === st ? '#E0F6FD' : '#FFFFFF',
                  color: stageFilter === st ? '#002970' : '#475569',
                  fontSize: '0.78rem',
                  fontWeight: stageFilter === st ? '700' : '500',
                  cursor: 'pointer'
                }}
              >
                {st === 'All' ? 'All Stages' : `Stage ${st}`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Projects Table */}
      <div className="paytm-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="paytm-table-container" style={{ border: 'none' }}>
          <table className="paytm-table">
            <thead>
              <tr>
                <th>Project ID</th>
                <th>Project &amp; Type</th>
                <th>Govt Department</th>
                <th>Stage &amp; Sub-Status</th>
                <th>Desk / Authority</th>
                <th>Progress</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProjects.map((p) => (
                <tr key={p.id}>
                  <td style={{ fontWeight: '700', color: '#002970', fontSize: '0.82rem' }}>
                    {p.code}
                  </td>
                  <td>
                    <div style={{ fontWeight: '700', color: '#002970' }}>{p.name}</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748B' }}>{p.customer} • <span style={{ color: '#007AA6', fontWeight: '600' }}>{p.projectType}</span></div>
                  </td>
                  <td style={{ fontSize: '0.8rem', color: '#334155', fontWeight: '600' }}>
                    {p.govtDepartment}
                  </td>
                  <td>
                    <div style={{ fontSize: '0.8rem', color: '#002970', fontWeight: '700' }}>{p.currentStage}</div>
                    <div style={{ fontSize: '0.74rem', fontWeight: '700', color: p.subStatus.includes('Hold') || p.subStatus.includes('Rejected') ? '#DC2626' : '#008BCB' }}>
                      {p.subStatus}
                    </div>
                  </td>
                  <td style={{ fontSize: '0.8rem', color: '#475569' }}>
                    <div style={{ fontWeight: '700', color: '#002970' }}>{p.internalDesk}</div>
                    <div style={{ fontSize: '0.72rem' }}>{p.assignedTo}</div>
                  </td>
                  <td>
                    <div style={{ width: '90px', height: '8px', background: '#E2E8F0', borderRadius: '4px', overflow: 'hidden', marginBottom: '4px' }}>
                      <div style={{ width: `${p.progress}%`, height: '100%', background: '#00BAF2' }} />
                    </div>
                    <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: '700' }}>{p.progress}% Done</span>
                  </td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                      <button 
                        type="button"
                        onClick={() => navigate(`/admin/projects/${p.id}/edit`)}
                        className="paytm-btn paytm-btn-outline paytm-btn-sm"
                        style={{ padding: '4px 8px', fontSize: '0.78rem' }}
                      >
                        Edit
                      </button>
                      <button 
                        type="button"
                        onClick={() => navigate(`/admin/projects/${p.id}`)}
                        className="paytm-btn paytm-btn-outline paytm-btn-sm"
                        style={{ color: '#008BCB', borderColor: '#00BAF2', padding: '4px 10px', fontSize: '0.78rem' }}
                      >
                        <span>Manage Stage</span>
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// -------------------------------------------------------------
// HELPER: CREATE PROJECT VIEW
// -------------------------------------------------------------
const CreateProjectView = ({ onCancel, onSave }) => {
  const [formData, setFormData] = useState({
    name: '',
    customer: '',
    projectType: PROJECT_TYPES[0],
    scheme: 'PMEGP Subsidy Loan',
    govtDepartment: GOVT_DEPARTMENTS[0],
    loanAmount: 2500000,
    stageNum: 1,
    subStatus: STAGE_OPTIONS[0].subStatuses[0],
    internalDesk: 'Sales',
    assignedTo: 'CA Rajesh Verma',
    targetBank: 'State Bank of India (SBI)',
    deadline: '2026-12-31'
  });

  const selectedStageObj = STAGE_OPTIONS.find(s => s.id === Number(formData.stageNum)) || STAGE_OPTIONS[0];

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name || !formData.customer) return;
    onSave(formData);
  };

  return (
    <div className="paytm-card" style={{ maxWidth: '850px', margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '1px solid #E2E8F0', paddingBottom: '16px', marginBottom: '24px' }}>
        <button type="button" onClick={onCancel} className="paytm-btn paytm-btn-outline paytm-btn-sm">
          <ArrowLeft size={16} />
          <span>Back</span>
        </button>
        <div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: '800', color: '#002970', margin: 0 }}>
            Create New Project (Multi-Project &amp; Scheme)
          </h2>
          <p style={{ margin: '2px 0 0', fontSize: '0.85rem', color: '#64748B' }}>
            Initialize 4-stage workflow (DUS Office ➔ Govt Dept ➔ Bank ➔ Subsidy Claim)
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px', marginBottom: '20px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', color: '#1E293B', marginBottom: '6px' }}>
              Project / Enterprise Title *
            </label>
            <input 
              type="text" 
              required
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. Sharma Call Center / Agro Unit"
              style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.9rem' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', color: '#1E293B', marginBottom: '6px' }}>
              Associated Customer / Enterprise *
            </label>
            <input 
              type="text" 
              required
              value={formData.customer}
              onChange={e => setFormData({ ...formData, customer: e.target.value })}
              placeholder="e.g. Sharma Industries"
              style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.9rem' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', color: '#1E293B', marginBottom: '6px' }}>
              Project Category / Type *
            </label>
            <select 
              value={formData.projectType}
              onChange={e => setFormData({ ...formData, projectType: e.target.value })}
              style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.9rem', background: '#fff' }}
            >
              {PROJECT_TYPES.map(pt => (
                <option key={pt} value={pt}>{pt}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', color: '#1E293B', marginBottom: '6px' }}>
              Concerned Government Department
            </label>
            <select 
              value={formData.govtDepartment}
              onChange={e => setFormData({ ...formData, govtDepartment: e.target.value })}
              style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.9rem', background: '#fff' }}
            >
              {GOVT_DEPARTMENTS.map(gd => (
                <option key={gd} value={gd}>{gd}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', color: '#1E293B', marginBottom: '6px' }}>
              Initial Stage
            </label>
            <select 
              value={formData.stageNum}
              onChange={e => {
                const stgNum = Number(e.target.value);
                const stgObj = STAGE_OPTIONS.find(s => s.id === stgNum) || STAGE_OPTIONS[0];
                setFormData({ ...formData, stageNum: stgNum, subStatus: stgObj.subStatuses[0] });
              }}
              style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.9rem', background: '#fff' }}
            >
              {STAGE_OPTIONS.map(s => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', color: '#1E293B', marginBottom: '6px' }}>
              Sub-Status / Hold Reason
            </label>
            <select 
              value={formData.subStatus}
              onChange={e => setFormData({ ...formData, subStatus: e.target.value })}
              style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.9rem', background: '#fff' }}
            >
              {selectedStageObj.subStatuses.map(sub => (
                <option key={sub} value={sub}>{sub}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', color: '#1E293B', marginBottom: '6px' }}>
              Project Value / Loan Amount (₹)
            </label>
            <input 
              type="number" 
              value={formData.loanAmount}
              onChange={e => setFormData({ ...formData, loanAmount: Number(e.target.value) })}
              style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.9rem' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', color: '#1E293B', marginBottom: '6px' }}>
              Internal Desk &amp; Authority Person
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <select 
                value={formData.internalDesk}
                onChange={e => setFormData({ ...formData, internalDesk: e.target.value })}
                style={{ width: '45%', padding: '10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem', background: '#fff' }}
              >
                <option value="Sales">Sales</option>
                <option value="Support">Support</option>
                <option value="Operations">Operations</option>
              </select>
              <input 
                type="text"
                value={formData.assignedTo}
                onChange={e => setFormData({ ...formData, assignedTo: e.target.value })}
                placeholder="Authority Name"
                style={{ width: '55%', padding: '10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}
              />
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', borderTop: '1px solid #E2E8F0', paddingTop: '16px' }}>
          <button type="button" onClick={onCancel} className="paytm-btn paytm-btn-outline">Cancel</button>
          <button type="submit" className="paytm-btn paytm-btn-primary" style={{ padding: '10px 24px', fontWeight: '700' }}>Create Project</button>
        </div>
      </form>
    </div>
  );
};

// -------------------------------------------------------------
// HELPER: EDIT PROJECT VIEW
// -------------------------------------------------------------
const EditProjectView = ({ project, onCancel, onSave }) => {
  const [formData, setFormData] = useState({
    name: project.name || '',
    customer: project.customer || '',
    projectType: project.projectType || PROJECT_TYPES[0],
    scheme: project.scheme || 'PMEGP Subsidy Loan',
    govtDepartment: project.govtDepartment || GOVT_DEPARTMENTS[0],
    loanAmount: project.loanAmount || 2500000,
    sanctioned: project.sanctioned || 0,
    stageNum: project.stageNum || 1,
    subStatus: project.subStatus || STAGE_OPTIONS[0].subStatuses[0],
    internalDesk: project.internalDesk || 'Operations',
    assignedTo: project.assignedTo || 'CA Rajesh Verma'
  });

  const selectedStageObj = STAGE_OPTIONS.find(s => s.id === Number(formData.stageNum)) || STAGE_OPTIONS[0];

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="paytm-card" style={{ maxWidth: '850px', margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '1px solid #E2E8F0', paddingBottom: '16px', marginBottom: '24px' }}>
        <button type="button" onClick={onCancel} className="paytm-btn paytm-btn-outline paytm-btn-sm">
          <ArrowLeft size={16} />
          <span>Back</span>
        </button>
        <div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: '800', color: '#002970', margin: 0 }}>
            Edit Project: {project.name}
          </h2>
          <p style={{ margin: '2px 0 0', fontSize: '0.85rem', color: '#64748B' }}>
            Update project stage, sub-status, department, or authority person
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px', marginBottom: '20px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', color: '#1E293B', marginBottom: '6px' }}>
              Project Title *
            </label>
            <input 
              type="text" 
              required
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.9rem' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', color: '#1E293B', marginBottom: '6px' }}>
              Project Type
            </label>
            <select 
              value={formData.projectType}
              onChange={e => setFormData({ ...formData, projectType: e.target.value })}
              style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.9rem', background: '#fff' }}
            >
              {PROJECT_TYPES.map(pt => (
                <option key={pt} value={pt}>{pt}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', color: '#1E293B', marginBottom: '6px' }}>
              Processing Stage
            </label>
            <select 
              value={formData.stageNum}
              onChange={e => {
                const stgNum = Number(e.target.value);
                const stgObj = STAGE_OPTIONS.find(s => s.id === stgNum) || STAGE_OPTIONS[0];
                setFormData({ ...formData, stageNum: stgNum, subStatus: stgObj.subStatuses[0] });
              }}
              style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.9rem', background: '#fff' }}
            >
              {STAGE_OPTIONS.map(s => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', color: '#1E293B', marginBottom: '6px' }}>
              Sub-Status / Hold Reason
            </label>
            <select 
              value={formData.subStatus}
              onChange={e => setFormData({ ...formData, subStatus: e.target.value })}
              style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.9rem', background: '#fff' }}
            >
              {selectedStageObj.subStatuses.map(sub => (
                <option key={sub} value={sub}>{sub}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', color: '#1E293B', marginBottom: '6px' }}>
              Govt Department
            </label>
            <select 
              value={formData.govtDepartment}
              onChange={e => setFormData({ ...formData, govtDepartment: e.target.value })}
              style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.9rem', background: '#fff' }}
            >
              {GOVT_DEPARTMENTS.map(gd => (
                <option key={gd} value={gd}>{gd}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', color: '#1E293B', marginBottom: '6px' }}>
              Authority Person
            </label>
            <input 
              type="text" 
              value={formData.assignedTo}
              onChange={e => setFormData({ ...formData, assignedTo: e.target.value })}
              style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.9rem' }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', borderTop: '1px solid #E2E8F0', paddingTop: '16px' }}>
          <button type="button" onClick={onCancel} className="paytm-btn paytm-btn-outline">Cancel</button>
          <button type="submit" className="paytm-btn paytm-btn-primary" style={{ padding: '10px 24px', fontWeight: '700' }}>Save &amp; Update Project</button>
        </div>
      </form>
    </div>
  );
};
