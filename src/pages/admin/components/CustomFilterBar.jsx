import React, { useState, useEffect } from 'react';
import { getApiUrl } from '../../../router/Router';
import { useApp } from '../../../context/AppContext';
import { Filter, Plus, Tag, X, Check, RotateCcw } from 'lucide-react';

export const CustomFilterBar = ({
  module = 'leads',
  onApplyFilter,
  onStatusesLoaded,
  activeFilterId,
  onClearFilter
}) => {
  const { showToast } = useApp();
  const [customStatuses, setCustomStatuses] = useState([]);
  const [savedFilters, setSavedFilters] = useState([]);

  const [showStatusCreator, setShowStatusCreator] = useState(false);
  const [newStatusName, setNewStatusName] = useState('');
  const [newStatusColor, setNewStatusColor] = useState('#00BAF2');

  const [showFilterBuilder, setShowFilterBuilder] = useState(false);
  const [filterName, setFilterName] = useState('');
  const [criteria, setCriteria] = useState({
    status: '',
    keyword: '',
    minAmount: '',
    dateFrom: '',
    dateTo: ''
  });

  const loadCustomViews = () => {
    fetch(getApiUrl(`api/v1/custom_views.php?action=list&module=${encodeURIComponent(module)}`))
      .then(r => r.json())
      .then(data => {
        if (data.status) {
          const st = Array.isArray(data.statuses) ? data.statuses : [];
          const flt = Array.isArray(data.filters) ? data.filters : [];
          setCustomStatuses(st);
          setSavedFilters(flt);
          if (onStatusesLoaded) onStatusesLoaded(st);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadCustomViews();
  }, [module]);

  const handleSaveStatus = async (e) => {
    e.preventDefault();
    if (!newStatusName.trim()) return;
    try {
      const res = await fetch(getApiUrl('api/v1/custom_views.php?action=create_status'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          module,
          status_name: newStatusName.trim(),
          color_hex: newStatusColor
        })
      });
      const data = await res.json();
      if (res.ok && data.status) {
        showToast(`Custom status "${newStatusName.trim()}" saved!`, 'success');
        setNewStatusName('');
        setShowStatusCreator(false);
        loadCustomViews();
      } else {
        showToast(data.message || 'Failed to save custom status.', 'error');
      }
    } catch {
      showToast('Network error saving custom status.', 'error');
    }
  };

  const handleSaveFilter = async (e) => {
    e.preventDefault();
    if (!filterName.trim()) {
      showToast('Please enter a name for your custom filter.', 'error');
      return;
    }
    try {
      const res = await fetch(getApiUrl('api/v1/custom_views.php?action=create_filter'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          module,
          filter_name: filterName.trim(),
          criteria
        })
      });
      const data = await res.json();
      if (res.ok && data.status) {
        showToast(`Custom filter "${filterName.trim()}" saved!`, 'success');
        if (onApplyFilter) onApplyFilter(data.data);
        setFilterName('');
        setShowFilterBuilder(false);
        loadCustomViews();
      } else {
        showToast(data.message || 'Failed to save filter.', 'error');
      }
    } catch {
      showToast('Network error saving custom filter.', 'error');
    }
  };

  const handleDeleteFilter = async (id, e) => {
    e.stopPropagation();
    try {
      await fetch(getApiUrl('api/v1/custom_views.php?action=delete_filter'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      if (activeFilterId === id && onClearFilter) onClearFilter();
      loadCustomViews();
      showToast('Custom filter removed.', 'info');
    } catch {}
  };

  return (
    <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '10px 14px', marginBottom: '14px' }}>
      {/* Top Row: Saved Filter Chips + Action Buttons */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12px', fontWeight: 700, color: '#002970', marginRight: '4px' }}>
            <Filter size={13} color="#00BAF2" /> Custom Filters:
          </span>

          {savedFilters.length === 0 && (
            <span style={{ fontSize: '11.5px', color: '#64748B' }}>No saved filters yet</span>
          )}

          {savedFilters.map(f => {
            const isActive = activeFilterId === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => (isActive ? onClearFilter?.() : onApplyFilter?.(f))}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '4px 10px',
                  borderRadius: '999px',
                  border: '1px solid',
                  borderColor: isActive ? '#002970' : '#CBD5E1',
                  background: isActive ? '#002970' : '#FFFFFF',
                  color: isActive ? '#FFFFFF' : '#334155',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                <span>{f.filter_name}</span>
                <X
                  size={12}
                  onClick={(e) => handleDeleteFilter(f.id, e)}
                  style={{ opacity: 0.75 }}
                />
              </button>
            );
          })}

          {activeFilterId && (
            <button
              type="button"
              onClick={() => onClearFilter?.()}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '4px 9px',
                borderRadius: '999px',
                border: 'none',
                background: '#FEE2E2',
                color: '#B91C1C',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              <RotateCcw size={11} /> Reset
            </button>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            onClick={() => {
              setShowStatusCreator(!showStatusCreator);
              setShowFilterBuilder(false);
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '5px 11px',
              borderRadius: '7px',
              border: '1px solid #CBD5E1',
              background: '#FFFFFF',
              color: '#002970',
              fontSize: '11.5px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            <Tag size={12} /> + Custom Status ({customStatuses.length})
          </button>

          <button
            type="button"
            onClick={() => {
              setShowFilterBuilder(!showFilterBuilder);
              setShowStatusCreator(false);
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '5px 11px',
              borderRadius: '7px',
              border: 'none',
              background: '#00BAF2',
              color: '#002970',
              fontSize: '11.5px',
              fontWeight: 800,
              cursor: 'pointer'
            }}
          >
            <Plus size={13} /> Build Custom Filter
          </button>
        </div>
      </div>

      {/* Inline Panel 1: Create Custom Status */}
      {showStatusCreator && (
        <form onSubmit={handleSaveStatus} style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <input
            type="text"
            required
            placeholder="New status name (e.g. Bank Inspection Pending)..."
            value={newStatusName}
            onChange={e => setNewStatusName(e.target.value)}
            style={{ flex: 1, minWidth: '220px', padding: '7px 10px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '12px' }}
          />
          <input
            type="color"
            value={newStatusColor}
            onChange={e => setNewStatusColor(e.target.value)}
            title="Pick status badge color"
            style={{ width: '36px', height: '32px', border: '1px solid #CBD5E1', borderRadius: '6px', cursor: 'pointer', padding: '2px' }}
          />
          <button type="submit" style={{ padding: '7px 14px', borderRadius: '6px', border: 'none', background: '#002970', color: '#FFFFFF', fontSize: '12px', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <Check size={13} /> Save Status
          </button>
          {customStatuses.length > 0 && (
            <div style={{ width: '100%', display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
              {customStatuses.map(cs => (
                <span key={cs.id} style={{ fontSize: '11px', fontWeight: 700, padding: '2px 8px', borderRadius: '999px', background: '#FFFFFF', border: `1px solid ${cs.color_hex}`, color: cs.color_hex }}>
                  {cs.status_name}
                </span>
              ))}
            </div>
          )}
        </form>
      )}

      {/* Inline Panel 2: Build & Save Custom Filter */}
      {showFilterBuilder && (
        <form onSubmit={handleSaveFilter} style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px solid #E2E8F0', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px', alignItems: 'end' }}>
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>Filter Name *</label>
            <input type="text" required placeholder="e.g. Jaipur High Value" value={filterName} onChange={e => setFilterName(e.target.value)} style={{ width: '100%', padding: '7px 9px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '12px' }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>Status / Stage Contains</label>
            <input type="text" placeholder="e.g. New Lead / Pending" value={criteria.status} onChange={e => setCriteria({ ...criteria, status: e.target.value })} style={{ width: '100%', padding: '7px 9px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '12px' }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>Keyword (Name/City)</label>
            <input type="text" placeholder="e.g. Jaipur, Agro" value={criteria.keyword} onChange={e => setCriteria({ ...criteria, keyword: e.target.value })} style={{ width: '100%', padding: '7px 9px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '12px' }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>Min Value / Loan (₹)</label>
            <input type="number" placeholder="e.g. 500000" value={criteria.minAmount} onChange={e => setCriteria({ ...criteria, minAmount: e.target.value })} style={{ width: '100%', padding: '7px 9px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '12px' }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>From Date</label>
            <input type="date" value={criteria.dateFrom} onChange={e => setCriteria({ ...criteria, dateFrom: e.target.value })} style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '12px' }} />
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button type="submit" style={{ flex: 1, padding: '8px 12px', borderRadius: '6px', border: 'none', background: '#002970', color: '#FFFFFF', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}>
              Save &amp; Apply
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
