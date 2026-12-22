import React,{useCallback,useEffect,useMemo,useState} from 'react';
import {ArchiveRestore,Search,RefreshCw,Trash2,Info,AlertCircle} from 'lucide-react';
import {apiRequest} from '../api/client';
const RESOURCES=[
 {module:'States',endpoint:'/backoffice/geography/states',name:r=>r.name_en||r.official_code},
 {module:'Districts',endpoint:'/backoffice/geography/districts',name:r=>r.name_en||r.official_code},
 {module:'Parliamentary Constituencies',endpoint:'/backoffice/geography/parliamentary-constituencies',name:r=>r.name_en||r.official_code},
 {module:'Assembly Constituencies',endpoint:'/backoffice/geography/assembly-constituencies',name:r=>r.name_en||r.official_code},
 {module:'Local Bodies',endpoint:'/backoffice/geography/local-bodies',name:r=>r.name_en||r.official_code},
 {module:'Wards',endpoint:'/backoffice/geography/wards',name:r=>r.name_en||r.official_code},
 {module:'Villages',endpoint:'/backoffice/geography/villages',name:r=>r.name_en||r.official_code},
 {module:'Habitations',endpoint:'/backoffice/geography/habitations',name:r=>r.name_en||r.official_code},
 {module:'Office Types',endpoint:'/backoffice/office-types',name:r=>r.name_en||r.code},
 {module:'Skills',endpoint:'/backoffice/skills',name:r=>r.name_en||r.code},
 {module:'Volunteer Availability',endpoint:'/backoffice/volunteer-availability',name:r=>`Volunteer #${r.volunteer_id} · ${r.day_of_week??''}`},
 {module:'Issue Categories',endpoint:'/backoffice/issue-categories',name:r=>r.name_en||r.code},
 {module:'Organisation Unit Types',endpoint:'/backoffice/organisation-unit-types',name:r=>r.name_en||r.code},
 {module:'Organisation Role Types',endpoint:'/backoffice/organisation-role-types',name:r=>r.name_en||r.code},
 {module:'Users',endpoint:'/backoffice/users',name:r=>r.full_name_en||r.username}
];
const unwrap=v=>v?.data?.items||v?.items||v?.data?.records||v?.records||v?.data?.results||v?.results||(Array.isArray(v?.data)?v.data:Array.isArray(v)?v:[]);
export default function TrashPage(){
 const [rows,setRows]=useState([]),[module,setModule]=useState('All modules'),[search,setSearch]=useState(''),[loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState(''),[restoring,setRestoring]=useState('');
 const load=useCallback(async()=>{setLoading(true);setError('');const results=await Promise.all(RESOURCES.map(async cfg=>{try{const r=await apiRequest(`${cfg.endpoint}?page=1&limit=200&is_active=false`);return unwrap(r).filter(x=>x.is_active===false||x.is_active===0||x.is_active==='0').map(x=>({id:x.id,module:cfg.module,endpoint:cfg.endpoint,name:cfg.name(x)||`Record #${x.id}`,record:x,deletedAt:x.updated_at||x.modified_at||null}));}catch(e){return {failed:cfg.module,message:e.message};}}));const failed=results.filter(x=>!Array.isArray(x));const records=results.filter(Array.isArray).flat();setRows(records);if(failed.length)setNotice(`Some modules could not be checked: ${failed.map(x=>x.failed).join(', ')}.`);else setNotice('Inactive records are listed as Trash because these resources expose is_active but no separate is_deleted marker. Existing intentionally inactive records are included.');setLoading(false);},[]);
 useEffect(()=>{load();},[load]);
 const modules=useMemo(()=>['All modules',...new Set(rows.map(r=>r.module))],[rows]);
 const filtered=useMemo(()=>rows.filter(r=>(module==='All modules'||r.module===module)&&(!search||`${r.id} ${r.name}`.toLowerCase().includes(search.toLowerCase()))),[rows,module,search]);
 const restore=async row=>{setRestoring(`${row.module}-${row.id}`);setError('');try{await apiRequest(`${row.endpoint}/${row.id}`,{method:'PUT',body:JSON.stringify({is_active:true})});setRows(v=>v.filter(x=>!(x.module===row.module&&x.id===row.id)));setNotice(`${row.name} reactivated successfully.`);}catch(e){setError(e.message||'Unable to restore record.');}finally{setRestoring('');}};
 return <section className="geo-page"><div className="geo-heading"><div><div className="page-eyebrow">SYSTEM ADMINISTRATION / RECORD RECOVERY</div><h1><Trash2 size={24} style={{verticalAlign:'-4px',marginRight:9}}/>Trash</h1><p>Inactive records from resources that support the is_active lifecycle field.</p></div><button className="geo-secondary" type="button" onClick={load} disabled={loading}><RefreshCw size={15} className={loading?'spin-icon':''}/>Refresh</button></div>
 <div className="trash-summary"><div><span>Inactive records</span><strong>{loading?'…':rows.length.toLocaleString()}</strong><small>Across supported resources</small></div><div><span>Modules with records</span><strong>{new Set(rows.map(x=>x.module)).size}</strong><small>Currently returned by API</small></div><div><span>Restore</span><strong>Available</strong><small>Reactivates is_active = true</small></div></div>
 <div className="trash-api-notice"><Info size={18}/><div><strong>How this Trash works</strong><p>These API resources support is_active updates and inactive filtering. Since they do not expose is_deleted, the Trash also includes records that were already intentionally inactive. Restoring sets is_active to true.</p></div></div>
 {notice&&<div className="trash-footer-note">{notice}</div>}{error&&<div className="dashboard-error"><AlertCircle size={16}/>{error}</div>}
 <div className="geo-toolbar trash-toolbar"><div className="geo-search"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search record name or ID"/></div><select value={module} onChange={e=>setModule(e.target.value)}>{modules.map(m=><option key={m}>{m}</option>)}</select></div>
 <div className="geo-table-wrap"><table className="geo-table"><thead><tr><th>Record</th><th>Module</th><th>ID</th><th>Updated</th><th>State</th><th>Actions</th></tr></thead><tbody>{loading?<tr><td colSpan="6" className="geo-state">Loading inactive records…</td></tr>:filtered.length===0?<tr><td colSpan="6" className="geo-state"><Trash2 size={24}/><strong>No inactive records found</strong><span>Inactive records returned by the supported API resources will appear here.</span></td></tr>:filtered.map(r=><tr key={`${r.module}-${r.id}`}><td>{r.name}</td><td>{r.module}</td><td>{r.id}</td><td>{r.deletedAt||'—'}</td><td><span className="geo-status is-inactive">Inactive</span></td><td><button className="geo-secondary" onClick={()=>restore(r)} disabled={!!restoring}><ArchiveRestore size={14}/>{restoring===`${r.module}-${r.id}`?'Restoring…':'Restore'}</button></td></tr>)}</tbody></table></div>
 </section>;
}
