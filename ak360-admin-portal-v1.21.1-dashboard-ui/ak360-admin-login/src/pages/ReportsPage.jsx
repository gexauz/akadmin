import React from 'react';
import CsvExportButton from '../components/CsvExportButton';
import TableLoadingRows from '../components/TableLoadingRows';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, BarChart3, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Download, FileSpreadsheet, FileText, RefreshCw, Search } from 'lucide-react';
import { API_BASE_URL, apiRequest, getToken } from '../api/client';

const unwrap = r => Array.isArray(r) ? r : r?.data?.items || r?.data?.rows || r?.items || r?.rows || r?.data?.reports || r?.reports || r?.data || [];
const totalOf = (r, rows) => Number(r?.meta?.total ?? r?.pagination?.total ?? r?.total ?? rows.length);
const human = s => String(s ?? '—').replaceAll('_', ' ').replaceAll('-', ' ').replace(/\b\w/g, c => c.toUpperCase());
const REPORT_FILTERS = {
  'representative-directory': [
    { name: 'search', label: 'Search', type: 'text' },
    { name: 'office_type', label: 'Office type', type: 'text' },
    { name: 'office_status', label: 'Office status', type: 'select', options: ['draft','active','inactive','archived'] },
    { name: 'verification_status', label: 'Verification', type: 'select', options: ['unknown','unverified','pending_review','verified','rejected','archived'] },
    { name: 'is_current', label: 'Current appointment', type: 'boolean' },
    { name: 'date_from', label: 'From date', type: 'date' }, { name: 'date_to', label: 'To date', type: 'date' }
  ],
  'office-vacancy': [
    { name: 'search', label: 'Search', type: 'text' }, { name: 'office_type', label: 'Office type', type: 'text' },
    { name: 'verification_status', label: 'Verification', type: 'select', options: ['unknown','unverified','pending_review','verified','rejected','archived'] },
    { name: 'is_vacant', label: 'Vacant only', type: 'boolean' }
  ],
  'civic-issues': [
    { name: 'search', label: 'Search', type: 'text' },
    { name: 'status', label: 'Issue status', type: 'select', options: ['registered','verified','assigned','in_follow_up','resolved','confirmed','reopened','closed'] },
    { name: 'urgency', label: 'Urgency', type: 'select', options: ['low','medium','high','critical'] },
    { name: 'category', label: 'Category', type: 'text' },
    { name: 'date_from', label: 'From date', type: 'date' }, { name: 'date_to', label: 'To date', type: 'date' }
  ],
  'member-data-quality': [
    { name: 'search', label: 'Search', type: 'text' },
    ...['missing_mobile','missing_email','missing_location','missing_pin','has_biodata_consent'].map(name => ({ name, label: human(name), type: 'boolean' })),
    { name: 'registration_status', label: 'Registration status', type: 'select', options: ['draft','active','inactive','archived'] },
    { name: 'date_from', label: 'From date', type: 'date' }, { name: 'date_to', label: 'To date', type: 'date' }
  ]
};

export default function ReportsPage() {
  const [catalog, setCatalog] = useState([]), [catalogLoading, setCatalogLoading] = useState(true);
  const [selectedCode, setSelectedCode] = useState(''), [filters, setFilters] = useState({});
  const [rows, setRows] = useState([]), [columns, setColumns] = useState([]), [page, setPage] = useState(1), [total, setTotal] = useState(0);
  const [history, setHistory] = useState([]), [historyTotal, setHistoryTotal] = useState(0), [historyPage, setHistoryPage] = useState(1);
  const [searchHistory, setSearchHistory] = useState(''), [formatFilter, setFormatFilter] = useState('');
  const [loading, setLoading] = useState(false), [historyLoading, setHistoryLoading] = useState(false), [busy, setBusy] = useState(false);
  const [error, setError] = useState(''), [notice, setNotice] = useState('');
  const limit = 10;

  const loadCatalog = useCallback(async () => {
    setCatalogLoading(true); setError('');
    try {
      const result = await apiRequest('/backoffice/reports');
      const list = unwrap(result);
      setCatalog(list);
      if (!selectedCode && list.length) setSelectedCode(list[0].code || list[0].report_code || '');
    } catch (e) { setCatalog([]); setError(e.message || 'Unable to load report catalogue.'); }
    finally { setCatalogLoading(false); }
  }, [selectedCode]);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const q = new URLSearchParams({ page: String(historyPage), limit: String(limit) });
      if (searchHistory.trim()) q.set('search', searchHistory.trim());
      if (formatFilter) q.set('format', formatFilter);
      const result = await apiRequest(`/backoffice/report-exports?${q}`);
      const list = unwrap(result); setHistory(list); setHistoryTotal(totalOf(result, list));
    } catch (e) { setHistory([]); setHistoryTotal(0); setError(e.message || 'Unable to load export history.'); }
    finally { setHistoryLoading(false); }
  }, [historyPage, searchHistory, formatFilter]);

  useEffect(() => { loadCatalog(); }, [loadCatalog]);
  useEffect(() => { loadHistory(); }, [loadHistory]);

  const selectedReport = useMemo(() => catalog.find(x => (x.code || x.report_code) === selectedCode), [catalog, selectedCode]);
  const activeFilters = REPORT_FILTERS[selectedCode] || [];
  const filterKey = JSON.stringify(filters);

  const runReport = useCallback(async (nextPage = 1) => {
    if (!selectedCode) return;
    setLoading(true); setError(''); setNotice('');
    try {
      const q = new URLSearchParams({ page: String(nextPage), limit: String(limit) });
      Object.entries(JSON.parse(filterKey)).forEach(([key, value]) => { if (value !== '' && value !== null && value !== undefined) q.set(key, String(value)); });
      const result = await apiRequest(`/backoffice/reports/${encodeURIComponent(selectedCode)}?${q}`);
      const list = unwrap(result); setRows(list); setTotal(totalOf(result, list)); setColumns(list.length ? Object.keys(list[0]).slice(0, 12) : []); setPage(nextPage);
    } catch (e) { setRows([]); setColumns([]); setTotal(0); setError(e.message || 'Unable to run report.'); }
    finally { setLoading(false); }
  }, [selectedCode, filterKey]);

  useEffect(() => { if (selectedCode) runReport(1); else { setRows([]); setColumns([]); } }, [selectedCode]);

  const exportReport = async format => {
    if (!selectedCode) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const payload = { format };
      Object.entries(filters).forEach(([key, value]) => { if (value !== '' && value !== null && value !== undefined) payload[key] = value; });
      const headers = new Headers({ 'Content-Type': 'application/json' });
      const token = getToken(); if (token) headers.set('Authorization', `Bearer ${token}`);
      const response = await fetch(`${API_BASE_URL}/backoffice/reports/${encodeURIComponent(selectedCode)}/export`, { method: 'POST', headers, body: JSON.stringify(payload) });
      if (!response.ok) {
        const ct = response.headers.get('content-type') || ''; const body = ct.includes('json') ? await response.json().catch(() => ({})) : await response.text().catch(() => '');
        throw new Error(body?.message || body?.error || body || `Export failed (${response.status}).`);
      }
      const blob = await response.blob();
      const disposition = response.headers.get('content-disposition') || '';
      const filename = disposition.match(/filename\*?=(?:UTF-8''|\")?([^;\"]+)/i)?.[1] || `${selectedCode}.${format === 'xlsx' ? 'xlsx' : format}`;
      const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = decodeURIComponent(filename); document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
      setNotice(`${human(selectedCode)} export downloaded. Export history has been refreshed.`); await loadHistory();
    } catch (e) { setError(e.message || 'Unable to export report.'); }
    finally { setBusy(false); }
  };

  const historyPages = Math.max(1, Math.ceil(historyTotal / limit));
  return <section className="geo-page">
    <div className="geo-heading"><div><div className="page-eyebrow">INSIGHTS / REPORTING</div><h1>Reports</h1><p>Run permitted operational reports, apply supported filters and export up to 5,000 rows.</p></div><button className="geo-secondary" onClick={() => { loadCatalog(); loadHistory(); }}><RefreshCw size={15}/> Refresh</button></div>
<div className="geo-toolbar"><div className="geo-search"><Search size={16}/><input value={searchHistory} placeholder="Search report code or exporter…" onChange={e => { setSearchHistory(e.target.value); setHistoryPage(1); }}/></div><select value={formatFilter} onChange={e => {setFormatFilter(e.target.value);setHistoryPage(1);}}><option value="">All formats</option>{['csv','xlsx','pdf'].map(f=><option key={f} value={f}>{f.toUpperCase()}</option>)}</select><CsvExportButton rows={history} columns={['id','exported_at','exported_by','report_code','format','row_count']} filename="ak360-export-history.csv"/><button className="geo-icon-btn" onClick={loadHistory}><RefreshCw size={15}/></button></div>
      <div className="geo-table-wrap"><table className="geo-table"><thead><tr>{['id','exported_at','exported_by','report_code','format','row_count'].map(c=><th key={c}>{human(c)}</th>)}</tr></thead><tbody>{historyLoading ? <TableLoadingRows colSpan={6} label="Loading export history…"/> : !history.length ? <tr><td colSpan="6" className="geo-state">No export history found.</td></tr> : history.map((r,i)=><tr key={r.id ?? i}><td>{r.id ?? '—'}</td><td>{r.exported_at ?? '—'}</td><td>{r.exported_by ?? '—'}</td><td>{r.report_code ?? '—'}</td><td><span className="geo-status is-pending">{String(r.format || '—').toUpperCase()}</span></td><td>{r.row_count ?? '—'}</td></tr>)}</tbody></table></div>
      <div className="geo-pagination"><span>Showing {history.length ? (historyPage-1)*limit+1 : 0}–{Math.min(historyPage*limit,historyTotal)} of {historyTotal}</span><div><button disabled={historyPage<=1||historyLoading} onClick={()=>setHistoryPage(p=>p-1)}><ChevronLeft size={16}/></button><span>{historyPage}</span><button disabled={historyPage>=historyPages||historyLoading} onClick={()=>setHistoryPage(p=>p+1)}><ChevronRight size={16}/></button></div></div>
    </section>
  </section>;
}
function FileBarChartIcon(){ return <BarChart3 size={18}/>; }
