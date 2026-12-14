import React, { useState, useEffect } from 'react';
import { useRouter, getApiUrl } from '../../../router/Router';
import { useApp } from '../../../context/AppContext';
import { 
  BarChart3, 
  TrendingUp, 
  PieChart, 
  Download, 
  Calendar, 
  Filter, 
  Award, 
  IndianRupee, 
  Users, 
  Building2 
} from 'lucide-react';

export const ReportsModule = () => {
  const { navigate } = useRouter();
  const { showToast } = useApp();

  const [stateRows, setStateRows] = useState([]);
  const [summary, setSummary] = useState({ totalLeads: 0, totalCustomers: 0, activeCases: 0, totalRevenue: 0 });

  useEffect(() => {
    let isMounted = true;
    fetch(getApiUrl('api/v1/dashboard_stats.php'))
      .then(r => r.json())
      .then(res => {
        if (!isMounted || !res.status) return;
        const payload = res.data || res;
        const sum = payload.metrics || payload.summary || {};
        setSummary({
          totalLeads: Number(sum.total_leads || 0),
          totalCustomers: Number(sum.total_customers || 0),
          activeCases: Number(sum.active_projects || 0),
          totalRevenue: Number(sum.total_revenue || 0)
        });
        const stDist = payload.state_distribution || res.state_distribution;
        if (Array.isArray(stDist)) {
          setStateRows(stDist);
        }
      })
      .catch(() => {});
    return () => { isMounted = false; };
  }, []);

  const totalStateCount = stateRows.reduce((s, r) => s + Number(r.count || 0), 0) || 1;
  const palette = ['#00BAF2', '#008BCB', '#16A34A', '#F59E0B', '#002970'];

  const handleExportCsv = () => {
    const lines = [
      'Metric,Value',
      `Total Leads,${summary.totalLeads}`,
      `Total Customers,${summary.totalCustomers}`,
      `Active Cases,${summary.activeCases}`,
      `Total Revenue INR,${summary.totalRevenue}`,
      '',
      'State,Count',
      ...stateRows.map(r => `"${r.state || 'Unknown'}",${r.count || 0}`)
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DUS_MIS_Report_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('MIS Audit CSV exported!', 'success');
  };

  return (
    <div>
      <div className="paytm-page-header">
        <div>
          <h1 className="paytm-page-title">Executive Reports &amp; Analytics</h1>
          <p className="paytm-page-subtitle">
            Live database analytics: lead distribution, customer onboarding, cases &amp; revenue
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button 
            type="button"
            onClick={handleExportCsv}
            className="paytm-btn paytm-btn-primary"
          >
            <Download size={16} />
            <span>Export MIS CSV</span>
          </button>
        </div>
      </div>

      {/* Grid of Report Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        {/* State-wise Lead Inflow */}
        <div className="paytm-card">
          <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#002970', marginBottom: '16px' }}>
            State-wise Entrepreneur Distribution (Live DB)
          </h3>
          {stateRows.length === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', color: '#64748B', fontSize: '0.88rem' }}>
              No state records in database yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {stateRows.map((item, idx) => {
                const cnt = Number(item.count || 0);
                const pct = `${Math.round((cnt / totalStateCount) * 100)}%`;
                return (
                  <div key={idx}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '4px' }}>
                      <span style={{ fontWeight: '600', color: '#1E293B' }}>{item.state || 'Other'}</span>
                      <span style={{ fontWeight: '700', color: '#002970' }}>{cnt} ({pct})</span>
                    </div>
                    <div style={{ width: '100%', height: '8px', background: '#F1F5F9', borderRadius: '4px', overflow: 'hidden' }}>
                      <div style={{ width: pct, height: '100%', background: palette[idx % palette.length] }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Live Executive Summary */}
        <div className="paytm-card">
          <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#002970', marginBottom: '16px' }}>
            Live Database Portfolio Summary
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div style={{ background: '#F8FAFC', padding: '14px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: '600' }}>TOTAL LEADS</div>
              <div style={{ fontSize: '1.5rem', fontWeight: '800', color: '#002970', marginTop: '4px' }}>{summary.totalLeads}</div>
            </div>
            <div style={{ background: '#F8FAFC', padding: '14px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: '600' }}>CUSTOMERS</div>
              <div style={{ fontSize: '1.5rem', fontWeight: '800', color: '#16A34A', marginTop: '4px' }}>{summary.totalCustomers}</div>
            </div>
            <div style={{ background: '#F8FAFC', padding: '14px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: '600' }}>ACTIVE PROJECTS</div>
              <div style={{ fontSize: '1.5rem', fontWeight: '800', color: '#008BCB', marginTop: '4px' }}>{summary.activeCases}</div>
            </div>
            <div style={{ background: '#F8FAFC', padding: '14px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: '600' }}>REVENUE (INR)</div>
              <div style={{ fontSize: '1.5rem', fontWeight: '800', color: '#002970', marginTop: '4px' }}>₹{summary.totalRevenue.toLocaleString('en-IN')}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
