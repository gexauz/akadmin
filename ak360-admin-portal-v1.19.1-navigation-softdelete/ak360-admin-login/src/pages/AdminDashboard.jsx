import React from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CalendarDays, Database, RefreshCw, Users, Activity } from 'lucide-react';
import { apiRequest } from '../api/client';

const localDate = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};
const labelOf = (value) => String(value ?? '').replaceAll('_', ' ').replaceAll('-', ' ').replace(/\b\w/g, c => c.toUpperCase());

function flattenMetrics(value, prefix = '') {
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => {
      const key = item?.label || item?.name || item?.status || `${prefix || 'Item'} ${index + 1}`;
      const val = item && typeof item === 'object' ? (item.count ?? item.total ?? item.value ?? item) : item;
      return val && typeof val === 'object' ? flattenMetrics(val, key) : [{ label: labelOf(key), value: val }];
    });
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, val]) => {
      const label = prefix ? `${prefix} / ${labelOf(key)}` : labelOf(key);
      if (val && typeof val === 'object') {
        const direct = val.count ?? val.total ?? val.value;
        return direct !== undefined ? [{ label, value: direct }] : flattenMetrics(val, label);
      }
      return [{ label, value: val }];
    });
  }
  return value === undefined || value === null ? [] : [{ label: labelOf(prefix || 'Value'), value }];
}

function MetricPanel({ title, icon: Icon, data, description }) {
  const rows = flattenMetrics(data);
  const numeric = rows.map(row => Number(row.value)).filter(Number.isFinite);
  const max = Math.max(1, ...numeric);
  return <section className="metric-panel">
    <div className="panel-heading"><div className="panel-icon"><Icon size={17}/></div><div><h3>{title}</h3><small>{description}</small></div></div>
    {rows.length ? <div className="metric-rows">{rows.map((row, index) => {
      const n = Number(row.value);
      const isNumeric = row.value !== '' && row.value !== null && Number.isFinite(n);
      return <div className="metric-row" key={`${row.label}-${index}`}>
        <span>{row.label}</span><strong>{String(row.value)}</strong>
        {isNumeric && <div className="metric-bar-track"><div className="metric-bar-fill" style={{ width: `${Math.max(0, Math.min(100, (n / max) * 100))}%` }}/></div>}
      </div>;
    })}</div> : <div className="metric-empty">No metrics returned by the API.</div>}
  </section>;
}

export default function AdminDashboard() {
  const initialRange = useMemo(() => {
    const to = new Date();
    const from = new Date(); from.setDate(to.getDate() - 30);
    return { from: localDate(from), to: localDate(to) };
  }, []);
  const [dateFrom, setDateFrom] = useState(initialRange.from);
  const [dateTo, setDateTo] = useState(initialRange.to);
  const [appliedRange, setAppliedRange] = useState(initialRange);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async (range = appliedRange) => {
    setLoading(true); setError('');
    try {
      const query = new URLSearchParams();
      if (range.from) query.set('date_from', range.from);
      if (range.to) query.set('date_to', range.to);
      const result = await apiRequest(`/backoffice/dashboard?${query.toString()}`);
      setData(result?.data || result);
    } catch (e) {
      setError(e.message || 'Unable to load dashboard data.');
    } finally { setLoading(false); }
  }, [appliedRange]);

  useEffect(() => { loadDashboard(appliedRange); }, []);

  function applyRange(event) {
    event.preventDefault();
    if (dateFrom && dateTo && dateFrom > dateTo) {
      setError('Start date must be earlier than or equal to end date.');
      return;
    }
    const next = { from: dateFrom, to: dateTo };
    setAppliedRange(next);
    loadDashboard(next);
  }

  const issue = data?.issue_totals;
  const directory = data?.directory_completeness;
  const imports = data?.import_quality;
  return <div className="dashboard-page">
    <div className="page-heading">
      <div><div className="page-eyebrow">OVERVIEW</div><h1>Dashboard</h1><p>Live operational summary from the AK360 API.</p></div>
      <button className="refresh-button" onClick={() => loadDashboard(appliedRange)} disabled={loading}><RefreshCw size={15} className={loading ? 'spin-icon' : ''}/> Refresh</button>
    </div>

    <form className="dashboard-date-form" onSubmit={applyRange}>
      <div className="dashboard-date-title"><CalendarDays size={16}/><strong>Reporting period</strong><small>Filters issue and import metrics only. Directory figures remain current.</small></div>
      <label>From date<input type="date" value={dateFrom} max={dateTo || undefined} onChange={e => setDateFrom(e.target.value)}/></label>
      <label>To date<input type="date" value={dateTo} min={dateFrom || undefined} onChange={e => setDateTo(e.target.value)}/></label>
      <button className="geo-primary" type="submit" disabled={loading}>Apply dates</button>
    </form>

    {error && <div className="dashboard-error"><AlertCircle size={17}/><span>{error}</span><button type="button" onClick={() => loadDashboard(appliedRange)}>Retry</button></div>}
    {loading && !data ? <div className="dashboard-loading"><span className="spinner dark"/>Loading dashboard metrics…</div> : null}
    <div className="dashboard-grid dashboard-live-grid">
      <MetricPanel title="Issue totals" icon={AlertCircle} data={issue} description="Counts by status, urgency and category"/>
      <MetricPanel title="Directory completeness" icon={Users} data={directory} description="Members, active offices and representatives · current figures"/>
      <MetricPanel title="Import quality" icon={Database} data={imports} description="Import jobs and row outcomes"/>
    </div>
    {!loading && !error && data && !issue && !directory && !imports && <div className="metric-empty dashboard-no-data"><Activity size={18}/>The API response did not include issue_totals, directory_completeness or import_quality.</div>}
    <section className="dashboard-note"><div className="note-icon"><Activity size={18}/></div><div><strong>API-driven dashboard</strong><p>Data is loaded from <code>GET /backoffice/dashboard</code>. No sample or hardcoded metric values are displayed.</p></div><button onClick={() => loadDashboard(appliedRange)} aria-label="Reload dashboard"><RefreshCw size={16}/></button></section>
  </div>;
}
