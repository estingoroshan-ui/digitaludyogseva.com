import React, { useState, useEffect } from 'react';
import { useRouter, getApiUrl } from '../../../router/Router';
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
import { CustomFilterBar } from '../components/CustomFilterBar';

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

  const [projectsList, setProjectsList] = useState([]);
  const [customersList, setCustomersList] = useState([]);
  const [projectTasks, setProjectTasks] = useState([]);
  const [taskForm, setTaskForm] = useState({ title: '', assigned_to: '', due_date: '', priority: 'Medium' });
  const [reloadTick, setReloadTick] = useState(0);
  const [activeCustomFilter, setActiveCustomFilter] = useState(null);

  useEffect(() => {
    let isMounted = true;
    fetch(getApiUrl('api/v1/customers.php?action=list'))
      .then(res => res.json())
      .then(res => {
        if (isMounted && res.status && Array.isArray(res.data)) {
          setCustomersList(res.data);
        }
      })
      .catch(() => {});
    fetch(getApiUrl('api/v1/projects.php?action=list'))
      .then(res => res.json())
      .then(res => {
        if (!isMounted) return;
        if (res.status && Array.isArray(res.data)) {
          const mapped = res.data.map(p => ({
            id: p.id,
            code: p.case_code || `PRJ-${p.id}`,
            name: p.project_name || 'MSME Project',
            customer: p.customer_name || 'Customer',
            projectType: 'Govt Loan & Subsidy',
            scheme: p.department || 'Credit Appraisal',
            govtDepartment: p.department || 'Credit Appraisal Desk',
            loanAmount: Number(p.required_loan_amount || 0),
            sanctioned: Number(p.sanctioned_amount || 0),
            stageNum: Math.max(1, Math.min(4, Math.ceil((Number(p.progress_percent || 25)) / 25))),
            currentStage: p.current_stage || '1. Digital Udyog Seva (Office Prep)',
            subStatus: p.status || 'In Progress',
            progress: Number(p.progress_percent || 0),
            status: p.status || 'In Progress',
            internalDesk: 'Operations',
            assignedTo: p.assigned_to || 'Project Team',
            targetBank: 'Scheduled Bank',
            startDate: p.created_at ? String(p.created_at).split(' ')[0] : '',
            deadline: ''
          }));
          setProjectsList(mapped);
        } else {
          setProjectsList([]);
        }
      })
      .catch(() => {
        if (isMounted) setProjectsList([]);
      });
    return () => { isMounted = false; };
  }, [reloadTick]);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStageFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [stageRemark, setStageRemark] = useState('');
  const [stageLogs, setStageLogs] = useState([]);
  const stageFilter = statusFilter;

  // -------------------------------------------------------------
  // VIEW: CREATE PROJECT (/admin/projects/create)
  // -------------------------------------------------------------
  const detailProjId = detailMatch ? (detailMatch.params?.id || detailMatch.id) : null;
  useEffect(() => {
    if (!detailProjId) {
      setProjectTasks([]);
      return;
    }
    let isMounted = true;
    fetch(getApiUrl(`api/v1/projects.php?action=list_tasks&project_id=${detailProjId}`))
      .then(r => r.json())
      .then(res => {
        if (isMounted && res.status && Array.isArray(res.data)) {
          setProjectTasks(res.data);
        }
      })
      .catch(() => {});
    return () => { isMounted = false; };
  }, [detailProjId]);

  if (isCreateRoute) {
    return (
      <CreateProjectView
        customersList={customersList}
        onCancel={() => navigate('/admin/projects')}
        onSave={async (newProj) => {
          const stageObj = STAGE_OPTIONS.find(s => s.id === Number(newProj.stageNum)) || STAGE_OPTIONS[0];
          try {
            const res = await fetch(getApiUrl('api/v1/projects.php?action=create'), {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                project_name: newProj.name || `${newProj.customer} - ${newProj.scheme}`,
                customer_id: newProj.customer_id ? Number(newProj.customer_id) : null,
                customer_name: newProj.customer || '',
                department: newProj.govtDepartment || newProj.scheme || 'Credit Appraisal Desk',
                current_stage: stageObj.label,
                required_loan_amount: Number(newProj.loanAmount || 0),
                priority: 'Medium'
              })
            });
            const data = await res.json();
            if (res.ok && data.status) {
              showToast(`Project ${newProj.name} saved to database.`, 'success');
              setReloadTick(t => t + 1);
              navigate('/admin/projects');
            } else {
              showToast(data.message || 'Failed to save project.', 'error');
            }
          } catch (err) {
            showToast('Network error saving project.', 'error');
          }
        }}
      />
    );
  }

  // -------------------------------------------------------------
  // VIEW: EDIT PROJECT (/admin/projects/:id/edit)
  // -------------------------------------------------------------
  if (editMatch) {
    const editId = editMatch.params?.id || editMatch.id;
    const existing = projectsList.find(p => String(p.id) === String(editId));
    if (!existing) {
      return (
        <div className="paytm-card" style={{ padding: '40px', textAlign: 'center' }}>
          <div style={{ fontSize: '1rem', fontWeight: 700, color: '#002970', marginBottom: '12px' }}>
            Project not found or still loading...
          </div>
          <button type="button" onClick={() => navigate('/admin/projects')} className="paytm-btn paytm-btn-primary paytm-btn-sm">
            ← Back to Projects
          </button>
        </div>
      );
    }
    return (
      <EditProjectView
        project={existing}
        onCancel={() => navigate(`/admin/projects/${editId}`)}
        onSave={async (updated) => {
          const stageObj = STAGE_OPTIONS.find(s => s.id === Number(updated.stageNum)) || STAGE_OPTIONS[0];
          const progressPct = updated.stageNum === 4 && (updated.subStatus || '').includes('Closed') ? 100 : updated.stageNum * 25;
          try {
            await fetch(getApiUrl('api/v1/projects.php?action=advance_stage'), {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                id: existing.id,
                stage: stageObj.label,
                progress_percent: progressPct,
                status: updated.subStatus || 'In Progress',
                notes: `Updated project ${updated.name || existing.name}`
              })
            });
          } catch {}
          setReloadTick(t => t + 1);
          showToast(`Project ${updated.name || existing.name} updated in database.`, 'success');
          navigate(`/admin/projects/${editId}`);
        }}
      />
    );
  }

  // -------------------------------------------------------------
  // VIEW: PROJECT WORKSPACE DETAILS (/admin/projects/:id)
  // -------------------------------------------------------------
  if (detailMatch) {
    const projId = detailMatch.params?.id || detailMatch.id;
    const project = projectsList.find(p => String(p.id) === String(projId));
    if (!project) {
      return (
        <div className="paytm-card" style={{ padding: '40px', textAlign: 'center' }}>
          <div style={{ fontSize: '1rem', fontWeight: 700, color: '#002970', marginBottom: '12px' }}>
            Project not found or still loading...
          </div>
          <button type="button" onClick={() => navigate('/admin/projects')} className="paytm-btn paytm-btn-primary paytm-btn-sm">
            ← Back to Projects
          </button>
        </div>
      );
    }
    const currentStageObj = STAGE_OPTIONS.find(s => s.id === project.stageNum) || STAGE_OPTIONS[0];

    const handleUpdateStageAndSub = async (newStageNum, newSubStatus, newDept, newDesk, newAuth) => {
      const stg = STAGE_OPTIONS.find(s => s.id === Number(newStageNum)) || STAGE_OPTIONS[0];
      const newProgress = stg.id === 4 && newSubStatus.includes('Closed') ? 100 : Math.min(95, stg.id * 22 + 5);
      const nextStatus = newSubStatus.includes('Hold') ? 'Pending' : newSubStatus.includes('Rejected') ? 'On Hold / Rejected' : 'In Progress';
      try {
        await fetch(getApiUrl('api/v1/projects.php?action=advance_stage'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: project.id,
            stage: stg.label,
            progress_percent: newProgress,
            status: nextStatus,
            notes: `${stg.shortLabel} → ${newSubStatus}`
          })
        });
      } catch {}
      setProjectsList(prev => prev.map(p => String(p.id) === String(project.id) ? {
        ...p,
        stageNum: stg.id,
        currentStage: stg.label,
        subStatus: newSubStatus,
        govtDepartment: newDept || p.govtDepartment,
        internalDesk: newDesk || p.internalDesk,
        assignedTo: newAuth || p.assignedTo,
        progress: newProgress,
        status: nextStatus
      } : p));
      showToast(`Saved: ${stg.shortLabel} → ${newSubStatus}`, 'success');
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

        {/* Clean Visual Stepper */}
        <div className="paytm-card" style={{ padding: '22px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h3 style={{ fontSize: '1.08rem', fontWeight: '800', color: '#002970', margin: 0 }}>
                Project Progress Timeline
              </h3>
              <span style={{ fontSize: '0.8rem', color: '#64748B' }}>
                Step 1: Office Prep ➔ Step 2: Govt Dept ➔ Step 3: Bank ➔ Step 4: Subsidy Claim
              </span>
            </div>
            {project.stageNum < 4 && (
              <button
                type="button"
                onClick={() => {
                  const nextStg = STAGE_OPTIONS.find(s => s.id === project.stageNum + 1);
                  if (nextStg) handleUpdateStageAndSub(nextStg.id, nextStg.subStatuses[0], project.govtDepartment, project.internalDesk, project.assignedTo);
                }}
                className="paytm-btn paytm-btn-primary paytm-btn-sm"
                style={{ fontWeight: '700' }}
              >
                Move to Step {project.stageNum + 1} →
              </button>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '22px' }}>
            {STAGE_OPTIONS.map((stg) => {
              const isCompleted = stg.id < project.stageNum;
              const isCurrent = stg.id === project.stageNum;
              return (
                <div
                  key={stg.id}
                  style={{
                    padding: '12px 14px',
                    borderRadius: '10px',
                    background: isCurrent ? '#E0F6FD' : isCompleted ? '#F0FDF4' : '#F8FAFC',
                    border: '1px solid',
                    borderColor: isCurrent ? '#00BAF2' : isCompleted ? '#86EFAC' : '#E2E8F0'
                  }}
                >
                  <div style={{ fontSize: '0.72rem', fontWeight: '800', color: isCurrent ? '#007AA6' : isCompleted ? '#16A34A' : '#64748B' }}>
                    {isCompleted ? '✓ Done' : isCurrent ? '● Current Step' : `Step ${stg.id}`}
                  </div>
                  <div style={{ fontSize: '0.88rem', fontWeight: '800', color: '#002970', marginTop: '3px' }}>
                    {stg.shortLabel}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Simple 2-Column Controls */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '18px' }}>

            {/* Left Box: File Location & Status */}
            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '18px' }}>
              <div style={{ fontSize: '0.9rem', fontWeight: '800', color: '#002970', marginBottom: '12px' }}>
                1. File Location &amp; Status (फाइल अभी कहाँ है?)
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Select Stage
                  </label>
                  <select
                    value={project.stageNum}
                    onChange={(e) => {
                      const stg = STAGE_OPTIONS.find(s => s.id === Number(e.target.value)) || STAGE_OPTIONS[0];
                      handleUpdateStageAndSub(stg.id, stg.subStatuses[0], project.govtDepartment, project.internalDesk, project.assignedTo);
                    }}
                    style={{ width: '100%', padding: '9px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem', background: '#FFFFFF' }}
                  >
                    {STAGE_OPTIONS.map(s => (
                      <option key={s.id} value={s.id}>{s.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Exact Reason / Sub-Status
                  </label>
                  <select
                    value={project.subStatus}
                    onChange={(e) => handleUpdateStageAndSub(project.stageNum, e.target.value, project.govtDepartment, project.internalDesk, project.assignedTo)}
                    style={{ width: '100%', padding: '9px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem', background: '#FFFFFF' }}
                  >
                    {currentStageObj.subStatuses.map(sub => (
                      <option key={sub} value={sub}>{sub}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Concerned Govt Department
                  </label>
                  <select
                    value={project.govtDepartment}
                    onChange={(e) => handleUpdateStageAndSub(project.stageNum, project.subStatus, e.target.value, project.internalDesk, project.assignedTo)}
                    style={{ width: '100%', padding: '9px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem', background: '#FFFFFF' }}
                  >
                    {GOVT_DEPARTMENTS.map(dept => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Right Box: Responsible Team & Person */}
            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '18px' }}>
              <div style={{ fontSize: '0.9rem', fontWeight: '800', color: '#002970', marginBottom: '12px' }}>
                2. Assigned Team &amp; Officer (जिम्मेदार अधिकारी)
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Internal Desk
                  </label>
                  <select
                    value={project.internalDesk}
                    onChange={(e) => handleUpdateStageAndSub(project.stageNum, project.subStatus, project.govtDepartment, e.target.value, project.assignedTo)}
                    style={{ width: '100%', padding: '9px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem', background: '#FFFFFF' }}
                  >
                    <option value="Sales">Sales Desk (Onboarding)</option>
                    <option value="Operations">Operations Desk (File &amp; Dept Work)</option>
                    <option value="Support">Support Desk (Customer Follow-up)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                    Assigned Officer Name
                  </label>
                  <input
                    type="text"
                    value={project.assignedTo}
                    onChange={(e) => handleUpdateStageAndSub(project.stageNum, project.subStatus, project.govtDepartment, project.internalDesk, e.target.value)}
                    style={{ width: '100%', padding: '9px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem', background: '#FFFFFF' }}
                  />
                </div>

                <div style={{ padding: '10px 12px', background: '#FFFFFF', borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '0.78rem', color: '#64748B' }}>
                  Target Bank: <strong style={{ color: '#002970' }}>{project.targetBank || 'State Bank of India (SBI)'}</strong>
                </div>

                {/* Quick Update Remark */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!stageRemark.trim()) return;
                    setStageLogs([{ time: 'Just now', text: stageRemark.trim(), by: project.assignedTo }, ...stageLogs]);
                    setStageRemark('');
                    showToast('Update remark logged!', 'success');
                  }}
                  style={{ display: 'flex', gap: '8px', marginTop: '4px' }}
                >
                  <input
                    type="text"
                    placeholder="Add quick update note..."
                    value={stageRemark}
                    onChange={(e) => setStageRemark(e.target.value)}
                    style={{ flex: 1, padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.82rem' }}
                  />
                  <button type="submit" className="paytm-btn paytm-btn-primary paytm-btn-sm" style={{ whiteSpace: 'nowrap' }}>
                    + Log
                  </button>
                </form>

                {stageLogs.slice(0, 2).map((lg, idx) => (
                  <div key={idx} style={{ padding: '8px 10px', background: '#FFFFFF', borderRadius: '6px', border: '1px solid #E2E8F0', fontSize: '0.76rem' }}>
                    <div style={{ fontWeight: '600', color: '#002970' }}>{lg.text}</div>
                    <div style={{ color: '#64748B', fontSize: '0.7rem' }}>{lg.by} • {lg.time}</div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>

        {/* Project Tasks & Action Checklist (Persisted in MySQL) */}
        <div className="paytm-card" style={{ padding: '22px' }}>
          <h3 style={{ fontSize: '1.08rem', fontWeight: '800', color: '#002970', margin: '0 0 14px 0' }}>
            Project Tasks &amp; Action Checklist ({projectTasks.length})
          </h3>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!taskForm.title.trim()) return;
              try {
                const res = await fetch(getApiUrl('api/v1/projects.php?action=add_task'), {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    project_id: project.id,
                    title: taskForm.title.trim(),
                    assigned_to: taskForm.assigned_to.trim() || project.assignedTo || 'Project Team',
                    due_date: taskForm.due_date || null,
                    priority: taskForm.priority
                  })
                });
                const d = await res.json();
                if (res.ok && d.status && d.data) {
                  setProjectTasks(prev => [d.data, ...prev]);
                  setTaskForm({ title: '', assigned_to: '', due_date: '', priority: 'Medium' });
                  showToast('Project task saved to database!', 'success');
                } else {
                  showToast(d.message || 'Failed to add task.', 'error');
                }
              } catch {
                showToast('Network error adding task.', 'error');
              }
            }}
            style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 0.8fr auto', gap: '10px', alignItems: 'end', marginBottom: '16px' }}
          >
            <div>
              <label className="paytm-form-label">Task Title *</label>
              <input
                type="text"
                required
                className="paytm-form-control"
                placeholder="e.g. Collect Bank Statement & Finalize DPR"
                value={taskForm.title}
                onChange={e => setTaskForm({ ...taskForm, title: e.target.value })}
              />
            </div>
            <div>
              <label className="paytm-form-label">Assigned To</label>
              <input
                type="text"
                className="paytm-form-control"
                placeholder="Staff Name"
                value={taskForm.assigned_to}
                onChange={e => setTaskForm({ ...taskForm, assigned_to: e.target.value })}
              />
            </div>
            <div>
              <label className="paytm-form-label">Due Date</label>
              <input
                type="date"
                className="paytm-form-control"
                value={taskForm.due_date}
                onChange={e => setTaskForm({ ...taskForm, due_date: e.target.value })}
              />
            </div>
            <div>
              <label className="paytm-form-label">Priority</label>
              <select
                className="paytm-form-control"
                value={taskForm.priority}
                onChange={e => setTaskForm({ ...taskForm, priority: e.target.value })}
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <button type="submit" className="paytm-btn paytm-btn-primary paytm-btn-sm" style={{ height: '40px' }}>
              + Add Task
            </button>
          </form>

          {projectTasks.length === 0 ? (
            <div style={{ padding: '18px', textAlign: 'center', color: '#64748B', fontSize: '0.86rem', background: '#F8FAFC', borderRadius: '8px' }}>
              No tasks added to this project yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {projectTasks.map(tk => {
                const isDone = String(tk.status).toLowerCase() === 'completed';
                return (
                  <div key={tk.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: isDone ? '#F0FDF4' : '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', flex: 1 }}>
                      <input
                        type="checkbox"
                        checked={isDone}
                        onChange={async () => {
                          const nextSt = isDone ? 'Pending' : 'Completed';
                          setProjectTasks(prev => prev.map(x => x.id === tk.id ? { ...x, status: nextSt } : x));
                          try {
                            await fetch(getApiUrl('api/v1/projects.php?action=toggle_task'), {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ id: tk.id, status: nextSt })
                            });
                          } catch {}
                        }}
                      />
                      <span style={{ fontWeight: '700', fontSize: '0.88rem', color: isDone ? '#166534' : '#002970', textDecoration: isDone ? 'line-through' : 'none' }}>
                        {tk.title}
                      </span>
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.78rem', color: '#64748B' }}>
                      <span>{tk.assigned_to || 'Team'}</span>
                      {tk.due_date && <span>Due: {tk.due_date}</span>}
                      <span className={`paytm-badge ${isDone ? 'paytm-badge-success' : tk.priority === 'High' ? 'paytm-badge-warning' : 'paytm-badge-sky'}`}>
                        {isDone ? 'Completed' : tk.priority}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // VIEW 2: MAIN PROJECTS LIST (/admin/projects)
  // -------------------------------------------------------------
  const filteredProjects = projectsList.filter(p => {
    if (activeCustomFilter?.criteria) {
      const cr = activeCustomFilter.criteria;
      if (cr.status && !(p.currentStage || '').toLowerCase().includes(cr.status.toLowerCase()) && !(p.status || '').toLowerCase().includes(cr.status.toLowerCase())) return false;
      if (cr.keyword) {
        const kw = cr.keyword.toLowerCase();
        if (!p.name.toLowerCase().includes(kw) && !p.code.toLowerCase().includes(kw) && !p.customer.toLowerCase().includes(kw)) return false;
      }
      if (cr.minAmount && Number(p.loanAmount || 0) < Number(cr.minAmount)) return false;
    }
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

      {/* Custom Status & Custom Filter Builder */}
      <CustomFilterBar
        module="projects"
        activeFilterId={activeCustomFilter?.id}
        onApplyFilter={(f) => setActiveCustomFilter(f)}
        onClearFilter={() => setActiveCustomFilter(null)}
      />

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
const CreateProjectView = ({ customersList = [], onCancel, onSave }) => {
  const [formData, setFormData] = useState({
    name: '',
    customer_id: '',
    customer: '',
    projectType: PROJECT_TYPES[0],
    scheme: 'PMEGP Subsidy Loan',
    govtDepartment: GOVT_DEPARTMENTS[0],
    loanAmount: 2500000,
    stageNum: 1,
    subStatus: STAGE_OPTIONS[0].subStatuses[0],
    internalDesk: 'Operations',
    assignedTo: 'Project Team',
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
            {customersList.length > 0 ? (
              <select
                required
                value={formData.customer_id}
                onChange={e => {
                  const cid = e.target.value;
                  const found = customersList.find(c => String(c.id) === String(cid));
                  setFormData({
                    ...formData,
                    customer_id: cid,
                    customer: found ? (found.company_name || found.name) : ''
                  });
                }}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.9rem', background: '#fff' }}
              >
                <option value="">-- Select Registered Customer --</option>
                {customersList.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.company_name ? `${c.company_name} (${c.name})` : c.name}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                required
                value={formData.customer}
                onChange={e => setFormData({ ...formData, customer: e.target.value })}
                placeholder="Enter customer or enterprise name"
                style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.9rem' }}
              />
            )}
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
