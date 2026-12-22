import React, { useMemo, useState } from 'react';
import { AlertCircle, ArchiveRestore, Search, RefreshCw, Trash2, ShieldCheck, Info } from 'lucide-react';

const MODULES = ['All modules','Geography','Post Offices','Representatives & Offices','Members','Volunteers','Organisation','Local Issues','Issue Categories','Office Types','Offices'];
export default function TrashPage(){
  const [module,setModule]=useState('All modules');
  const [search,setSearch]=useState('');
  const [dateFrom,setDateFrom]=useState('');
  const [dateTo,setDateTo]=useState('');
  const [showInfo,setShowInfo]=useState(true);
  const rows=[];
  const filtered=useMemo(()=>rows.filter(r=>(module==='All modules'||r.module===module)&&(!search||`${r.id} ${r.name}`.toLowerCase().includes(search.toLowerCase()))),[module,search]);
  return <section className="geo-page">
    <div className="geo-heading">
      <div><div className="page-eyebrow">SYSTEM ADMINISTRATION / RECORD RECOVERY</div><h1><Trash2 size={24} style={{verticalAlign:'-4px',marginRight:9}}/>Trash</h1><p>Deleted records from eligible AK360 modules. Restore records without permanently deleting them.</p></div>
      <button className="geo-secondary" type="button" disabled><RefreshCw size={15}/> Refresh</button>
    </div>
    <div className="trash-summary">
      <div><span>Deleted records</span><strong>—</strong><small>Awaiting backend connection</small></div>
      <div><span>Eligible modules</span><strong>{MODULES.length-1}</strong><small>Configured for Trash</small></div>
      <div><span>Restore access</span><strong>System Admin</strong><small>Permission required</small></div>
    </div>
    {showInfo&&<div className="trash-api-notice"><Info size={18}/><div><strong>Trash API connection is pending</strong><p>The supplied API contract does not yet define a deleted-record listing or restore endpoint. This screen is ready for integration, but it will not display invented records or report a restore as successful.</p></div><button onClick={()=>setShowInfo(false)} aria-label="Dismiss">×</button></div>}
    <div className="geo-toolbar trash-toolbar">
      <div className="geo-search"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search record name or ID" /></div>
      <select value={module} onChange={e=>setModule(e.target.value)}>{MODULES.map(m=><option key={m}>{m}</option>)}</select>
      <label className="geo-filter-control">DELETED FROM<input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} disabled/></label>
      <label className="geo-filter-control">DELETED TO<input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} disabled/></label>
    </div>
    <div className="geo-table-wrap"><table className="geo-table"><thead><tr><th>Record</th><th>Module</th><th>Deleted by</th><th>Deleted date</th><th>Status</th><th>Actions</th></tr></thead><tbody>
      {filtered.length===0?<tr><td colSpan={6} className="geo-state"><Trash2 size={25}/><strong>No deleted records available</strong><span>Records will appear here after the backend supports soft-delete listing.</span></td>:filtered.map(r=><tr key={`${r.module}-${r.id}`}><td>{r.name}</td><td>{r.module}</td><td>{r.deletedBy}</td><td>{r.deletedAt}</td><td>{r.status}</td><td><button className="geo-secondary" disabled title="Restore API is not available"><ArchiveRestore size={14}/> Restore</button></td></tr>)}
    </tbody></table></div>
    <div className="trash-footer-note"><ShieldCheck size={16}/><span>Restore will be restricted to authorized System Administrators. Previous active/inactive state must be preserved.</span></div>
  </section>;
}
