import React from 'react';
import TableLoadingRows from '../components/TableLoadingRows';
import CsvExportButton from '../components/CsvExportButton';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AlertCircle, CalendarDays, ChevronLeft, ChevronRight, Eye, RefreshCw, Search, X } from 'lucide-react';
import { apiRequest } from '../api/client';

const LIMIT = 10;
const CONFIG = {
  logs: { title: 'Audit Logs', description: 'Read-only activity trail recorded by the AK360 API.', endpoint: '/backoffice/audit-logs', detail: '/backoffice/audit-logs/', columns: ['id','occurred_at','actor_user_id','action','entity_type','entity_id'], filters: [
    ['action','Action','text'],['entity_type','Entity type','text'],['entity_id','Entity ID','number'],['actor_user_id','Actor user ID','number'],['date_from','From date','date'],['date_to','To date','date']
  ]},
  'record-changes': { title: 'Record Change History', description: 'Immutable insert, update, verification, archive and restore history.', endpoint: '/backoffice/record-changes', detail: '/backoffice/record-changes/', columns: ['id','entity_type','entity_id','changed_at','changed_by','change_type'], filters: [
    ['entity_type','Entity type','text'],['entity_id','Entity ID','number'],['change_type','Change type','select',['insert','update','verify','archive','restore']],['changed_by','Changed by user ID','number'],['date_from','From date','date'],['date_to','To date','date']
  ]},
  'export-logs': { title: 'Export Logs', description: 'History of report exports. Export records are created by the report export workflow.', endpoint: '/backoffice/export-logs', detail: '/backoffice/export-logs/', columns: ['id','exported_at','exported_by','report_code','format','row_count'], filters: [
    ['report_code','Report code','text'],['format','Format','select',['csv','xlsx','pdf']],['exported_by','Exported by user ID','number'],['date_from','From date','date'],['date_to','To date','date']
  ]}
};
const unwrap = r => Array.isArray(r) ? r : r?.data?.items || r?.data?.rows || r?.items || r?.rows || r?.data || [];
const totalOf = (r, rows) => Number(r?.meta?.total ?? r?.pagination?.total ?? r?.total ?? rows.length);
const label = s => String(s ?? '—').replaceAll('_',' ').replaceAll('-',' ').replace(/\b\w/g,c=>c.toUpperCase());
const display = v => v == null || v === '' ? '—' : typeof v === 'object' ? JSON.stringify(v, null, 2) : String(v);

export default function AuditPage() {
  const { resource } = useParams();
  const key = resource === 'record-changes' ? 'record-changes' : resource === 'export-logs' ? 'export-logs' : 'logs';
  const config = CONFIG[key];
  const [rows,setRows] = useState([]), [total,setTotal] = useState(0), [page,setPage] = useState(1);
  const [search,setSearch] = useState(''), [filters,setFilters] = useState({}), [loading,setLoading] = useState(true), [error,setError] = useState('');
  const [selected,setSelected] = useState(null), [detailLoading,setDetailLoading] = useState(false);
  const filterKey = JSON.stringify(filters);
  const load = useCallback(async (nextPage=1) => {
    setLoading(true); setError('');
    try {
      const q = new URLSearchParams({page:String(nextPage),limit:String(LIMIT)});
      if (search.trim()) q.set('search',search.trim());
      Object.entries(JSON.parse(filterKey)).forEach(([k,v]) => { if (v !== '' && v != null) q.set(k,String(v)); });
      const result = await apiRequest(`${config.endpoint}?${q.toString()}`);
      const list = unwrap(result); setRows(Array.isArray(list) ? list : []); setTotal(totalOf(result,Array.isArray(list)?list:[])); setPage(nextPage);
    } catch(e) { setRows([]); setTotal(0); setError(e.message || `Unable to load ${config.title.toLowerCase()}.`); }
    finally { setLoading(false); }
  },[config,search,filterKey]);
  useEffect(()=>{load(1);},[load]);
  const pages = Math.max(1,Math.ceil(total/LIMIT));
  const openDetail = async row => {
    if (!row?.id) { setSelected(row); return; }
    setSelected(row); setDetailLoading(true);
    try { const result = await apiRequest(`${config.detail}${encodeURIComponent(row.id)}`); const data = result?.data && !Array.isArray(result.data) ? result.data : result; setSelected(data || row); }
    catch(e) { setError(e.message || 'Unable to load record details.'); }
    finally { setDetailLoading(false); }
  };
  const filterFields = useMemo(()=>config.filters,[config]);
  return <section className="geo-page">
    <div className="geo-heading"><div><div className="page-eyebrow">GOVERNANCE / AUDIT & REPORTS</div><h1>{config.title}</h1><p>{config.description}</p></div><CsvExportButton rows={rows} columns={config.columns} filename="ak360-audit.csv"/><button className="geo-secondary" onClick={()=>load(1)} disabled={loading}><RefreshCw size={15}/> Refresh</button></div>
    <div className="geo-stats"><div><span>Matching records</span><strong>{total.toLocaleString()}</strong></div><div><span>Current page</span><strong>{page} / {pages}</strong></div><div><span>Access mode</span><strong className="geo-api">Read only</strong></div></div>
    {error && <div className="geo-error"><AlertCircle size={16}/>{error}<button onClick={()=>load(page)}>Retry</button></div>}
    <div className="geo-toolbar"><div className="geo-search"><Search size={16}/><input value={search} placeholder="Search activity, entity, details or user…" onChange={e=>setSearch(e.target.value)} onKeyDown={e=>e.key==='Enter'&&load(1)}/></div>
      {filterFields.map(([name,title,type,options])=><label className="geo-filter-control" key={name}><span>{title}</span>{type==='select'?<select value={filters[name]||''} onChange={e=>setFilters(v=>({...v,[name]:e.target.value}))}><option value="">All</option>{options.map(o=><option key={o} value={o}>{label(o)}</option>)}</select>:<input aria-label={title} type={type} value={filters[name]||''} onChange={e=>setFilters(v=>({...v,[name]:e.target.value}))}/>}</label>)}
      <button className="geo-icon-btn" title="Apply filters" onClick={()=>load(1)}><Search size={15}/></button>
    </div>
    <div className="geo-table-wrap"><table className="geo-table"><thead><tr>{config.columns.map(c=><th key={c}>{label(c)}</th>)}<th className="geo-actions-head">Details</th></tr></thead><tbody>
      {loading?<TableLoadingRows colSpan={config.columns.length+1}/>:!rows.length?<tr><td className="geo-state" colSpan={config.columns.length+1}>No records found for the selected filters.</td></tr>:rows.map((row,i)=><tr key={row.id??i}>{config.columns.map(c=><td key={c}>{display(row[c])}</td>)}<td><div className="geo-row-actions"><button title="View details" onClick={()=>openDetail(row)}><Eye size={14}/></button></div></td></tr>)}
    </tbody></table></div>
    <div className="geo-pagination"><span>Showing {rows.length?(page-1)*LIMIT+1:0}–{Math.min(page*LIMIT,total)} of {total}</span><div><button disabled={page<=1||loading} onClick={()=>load(page-1)}><ChevronLeft size={16}/></button><span>{page}</span><button disabled={page>=pages||loading} onClick={()=>load(page+1)}><ChevronRight size={16}/></button></div></div>
    {selected && <div className="geo-modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&setSelected(null)}><section className="geo-modal"><div className="geo-modal-head"><div><div className="page-eyebrow">READ-ONLY RECORD</div><h2>{config.title} · #{selected.id??'—'}</h2></div><button onClick={()=>setSelected(null)} aria-label="Close"><X size={18}/></button></div>{detailLoading?<div className="geo-state">Loading record details…</div>:<div className="geo-detail-grid">{Object.entries(selected).map(([k,v])=><div key={k}><span>{label(k)}</span><strong>{display(v)}</strong></div>)}</div>}<div className="geo-modal-footer"><button className="geo-secondary" onClick={()=>setSelected(null)}>Close</button></div></section></div>}
  </section>;
}
