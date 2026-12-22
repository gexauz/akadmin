import ArchiveAction from '../components/ArchiveAction';
import RecordDetails from '../components/RecordDetails';
import { useLocation } from 'react-router-dom';
import React from 'react';
import TableLoadingRows from '../components/TableLoadingRows';
import CsvExportButton from '../components/CsvExportButton';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, Plus, RefreshCw, Pencil, Eye, X, ChevronLeft, ChevronRight, MapPinned, AlertCircle, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../api/client';

const STATUS = ['unknown','unverified','pending_review','verified','rejected','archived'];
const common = [
  {name:'official_code',label:'Official code',required:true},
  {name:'name_en',label:'Name (English)',required:true},
  {name:'name_ta',label:'Name (Tamil)'},
  {name:'source',label:'Source'},
  {name:'source_ref',label:'Source reference'},
  {name:'verification_status',label:'Verification status',type:'select',options:STATUS,required:true},
  {name:'is_active',label:'Active',type:'checkbox',defaultValue:true},
  {name:'boundary_version',label:'Boundary version'},
  {name:'effective_from',label:'Effective from',type:'date'},
  {name:'effective_to',label:'Effective to',type:'date'}
];
const resources = {
  states:{title:'States',path:'states',filters:['active','verification'],columns:['id','official_code','name_en','name_ta','verification_status','is_active'],fields:common},
  districts:{title:'Districts',path:'districts',filters:['active','verification'],columns:['id','state_id','official_code','name_en','name_ta','verification_status','is_active'],fields:[{name:'state_id',label:'State ID',type:'lookup',resource:'states',required:true},...common]},
  'parliamentary-constituencies':{title:'Parliamentary Constituencies',path:'parliamentary-constituencies',filters:['active','verification'],columns:['id','state_id','official_code','name_en','name_ta','verification_status'],fields:[{name:'state_id',label:'State ID',type:'lookup',resource:'states',required:true},...common]},
  'assembly-constituencies':{title:'Assembly Constituencies',path:'assembly-constituencies',filters:['active','verification'],columns:['id','state_id','official_code','name_en','name_ta','verification_status'],fields:[{name:'state_id',label:'State ID',type:'lookup',resource:'states',required:true},...common]},
  'local-bodies':{title:'Local Bodies',path:'local-bodies',filters:['active','verification'],columns:['id','district_id','name_en','name_ta','body_type','verification_status','is_active'],fields:[{name:'district_id',label:'District ID',type:'lookup',resource:'districts',required:true},{name:'official_code',label:'Official code',required:true},{name:'name_en',label:'Name (English)',required:true},{name:'name_ta',label:'Name (Tamil)'},{name:'body_type',label:'Body type',type:'select',options:['corporation','municipality','town_panchayat','village_panchayat','panchayat_union'],required:true},{name:'source',label:'Source'},{name:'source_ref',label:'Source reference'},{name:'verification_status',label:'Verification status',type:'select',options:STATUS,required:true},{name:'is_active',label:'Active',type:'checkbox',defaultValue:true}]},
  wards:{title:'Wards',path:'wards',filters:['active','verification'],columns:['id','local_body_id','official_code','name_en','name_ta','verification_status','is_active'],fields:[{name:'local_body_id',label:'Local body ID',type:'lookup',resource:'local-bodies',required:true},{name:'official_code',label:'Official code'},{name:'name_en',label:'Name (English)',required:true},{name:'name_ta',label:'Name (Tamil)'},{name:'source',label:'Source'},{name:'source_ref',label:'Source reference'},{name:'verification_status',label:'Verification status',type:'select',options:STATUS,required:true},{name:'is_active',label:'Active',type:'checkbox',defaultValue:true},{name:'boundary_version',label:'Boundary version'},{name:'effective_from',label:'Effective from',type:'date'},{name:'effective_to',label:'Effective to',type:'date'}]},
  'revenue-units':{title:'Revenue Units',path:'revenue-units',filters:['verification'],columns:['id','district_id','parent_id','unit_type','official_code','name_en','name_ta','verification_status'],fields:[{name:'district_id',label:'District ID',type:'lookup',resource:'districts',required:true},{name:'parent_id',label:'Parent revenue unit ID',type:'lookup',resource:'revenue-units'},{name:'unit_type',label:'Unit type',required:true},{name:'official_code',label:'Official code'},{name:'name_en',label:'Name (English)',required:true},{name:'name_ta',label:'Name (Tamil)'},{name:'source',label:'Source'},{name:'source_ref',label:'Source reference'},{name:'verification_status',label:'Verification status',type:'select',options:STATUS,required:true},{name:'is_active',label:'Active',type:'checkbox',defaultValue:true},{name:'boundary_version',label:'Boundary version'},{name:'effective_from',label:'Effective from',type:'date'},{name:'effective_to',label:'Effective to',type:'date'}]},
  villages:{title:'Villages',path:'villages',filters:['active','verification'],columns:['id','local_body_id','official_code','name_en','name_ta','verification_status','is_active'],fields:[{name:'local_body_id',label:'Local body ID',type:'lookup',resource:'states',required:true},...common]},
  habitations:{title:'Habitations',path:'habitations',filters:['active','verification'],columns:['id','village_id','ward_id','official_code','name_en','name_ta','verification_status','is_active'],fields:[{name:'village_id',label:'Village ID',type:'lookup',resource:'villages'},{name:'ward_id',label:'Ward ID',type:'lookup',resource:'wards'},{name:'official_code',label:'Official code'},{name:'name_en',label:'Name (English)',required:true},{name:'name_ta',label:'Name (Tamil)'},{name:'source',label:'Source'},{name:'source_ref',label:'Source reference'},{name:'verification_status',label:'Verification status',type:'select',options:STATUS,required:true},{name:'is_active',label:'Active',type:'checkbox',defaultValue:true}]},
  'polling-stations':{title:'Polling Stations',path:'polling-stations',filters:['active','verification'],columns:['id','station_number','name_en','name_ta','assembly_id','local_body_id','ward_id','village_id'],fields:[{name:'station_number',label:'Station number',required:true},{name:'name_en',label:'Name (English)',required:true},{name:'name_ta',label:'Name (Tamil)'},{name:'address',label:'Address',type:'textarea'},{name:'accessibility_notes',label:'Accessibility notes',type:'textarea'},{name:'assembly_id',label:'Assembly constituency ID',type:'number'},{name:'local_body_id',label:'Local body ID',type:'lookup',resource:'villages'},{name:'ward_id',label:'Ward ID',type:'lookup',resource:'wards'},{name:'village_id',label:'Village ID',type:'number'},{name:'source',label:'Source'},{name:'source_ref',label:'Source reference'},{name:'verification_status',label:'Verification status',type:'select',options:STATUS,required:true},{name:'is_active',label:'Active',type:'checkbox',defaultValue:true}]},
  'geographical-mappings':{title:'Geographical Mappings',path:'/backoffice/geographical-mappings',filters:['verification'],columns:['id','post_office_id','area_entity','area_id','match_quality','source'],fields:[{name:'post_office_id',label:'Post office ID',type:'lookup',resource:'post-offices',required:true},{name:'area_entity',label:'Area entity',type:'select',options:['district','local_body','ward','village','habitation'],required:true},{name:'area_id',label:'Area ID',type:'number',required:true},{name:'match_quality',label:'Match quality',type:'select',options:['verified','ambiguous','unmatched_candidate'],required:true},{name:'source',label:'Source'},{name:'verification_status',label:'Verification status',type:'select',options:STATUS,required:true},{name:'notes',label:'Notes',type:'textarea'}]},
  'geo-links':{title:'Geographical Links',path:'geo-links',filters:[],columns:['id','link_type','from_entity','from_id','to_entity','to_id'],fields:[{name:'link_type',label:'Link type',required:true},{name:'from_entity',label:'From entity',required:true},{name:'from_id',label:'From ID',type:'number',required:true},{name:'to_entity',label:'To entity',required:true},{name:'to_id',label:'To ID',type:'number',required:true},{name:'source',label:'Source'},{name:'notes',label:'Notes',type:'textarea'}]}
};
const base='/backoffice/geography/';
const endpointFor=(cfg)=>cfg.path.startsWith('/')?cfg.path:`${base}${cfg.path}`;
const unwrap = (v) => v?.data?.items || v?.items || v?.data?.records || v?.records || v?.data?.results || v?.results || (Array.isArray(v?.data)?v.data:Array.isArray(v)?v:[]);
const totalOf = (v, rows) => Number(v?.total ?? v?.data?.total ?? v?.pagination?.total ?? v?.meta?.total ?? rows.length);
const human = (s) => String(s ?? '').replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase());

function Field({field,value,onChange,lookupOptions=[]}) {
  if(field.type==='checkbox'&&field.name==='is_active') return <label className="active-switch-field"><span className="active-switch-copy"><strong>{field.label||'Account status'}</strong><small>{value?'Active — enabled and available':'Inactive — disabled and unavailable'}</small></span><input className="active-switch-input" type="checkbox" role="switch" aria-label={field.label||'Active status'} checked={Boolean(value)} onChange={e=>onChange(e.target.checked)}/></label>;
  if(field.type==='checkbox') return <label className="geo-check"><input type="checkbox" checked={Boolean(value)} onChange={e=>onChange(e.target.checked)}/><span>{field.label}</span></label>;
  if(field.type==='lookup') return <label className="geo-field"><span>{field.label}{field.required?' *':''}</span><select required={field.required} value={value ?? ''} onChange={e=>onChange(e.target.value)}><option value="">Select {field.label.toLowerCase()}</option>{lookupOptions.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>;
  if(field.type==='select') return <label className="geo-field"><span>{field.label}{field.required?' *':''}</span><select required={field.required} value={value ?? ''} onChange={e=>onChange(e.target.value)}><option value="">Select {field.label.toLowerCase()}</option>{field.options.map(x=><option key={x} value={x}>{human(x)}</option>)}</select></label>;
  const type=field.type==='number'?'number':field.type==='date'?'date':'text';
  return <label className={`geo-field ${field.type==='textarea'?'geo-span':''}`}><span>{field.label}{field.required?' *':''}</span>{field.type==='textarea'?<textarea rows="3" value={value??''} onChange={e=>onChange(e.target.value)}/>:<input type={type} required={field.required} value={value??''} onChange={e=>onChange(e.target.value)} />}</label>;
}

export default function GeographyPage(){
  const location = useLocation();
  const key=location.pathname.split('/').filter(Boolean).at(-1);
  const cfg=resources[key] || resources.states;
  const [rows,setRows]=useState([]),[page,setPage]=useState(1),[limit]=useState(10),[total,setTotal]=useState(0);
  const [search,setSearch]=useState(''),[active,setActive]=useState('true'),[verification,setVerification]=useState('');
  const [loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState('');
  const [modal,setModal]=useState(null),[form,setForm]=useState({}),[saving,setSaving]=useState(false),[lookups,setLookups]=useState({});
  const load=useCallback(async()=>{
    setLoading(true);setError('');
    try{
      const q=new URLSearchParams({page:String(page),limit:String(limit)});
      if(search.trim())q.set('search',search.trim());
      if(cfg.filters?.includes('active')&&active!=='')q.set('is_active',active);
      if(cfg.filters?.includes('verification')&&verification)q.set('verification_status',verification);
      const result=await apiRequest(`${endpointFor(cfg)}?${q.toString()}`);
      const data=unwrap(result);setRows(data);setTotal(totalOf(result,data));
    }catch(e){setRows([]);setTotal(0);setError(e.message||'Unable to load geography records.');}
    finally{setLoading(false);}
  },[cfg.path,page,limit,search,active,verification]);
  useEffect(()=>{load();},[load]);
  const loadLookups=async(fields)=>{
    const wanted=[...new Set(fields.filter(f=>f.type==='lookup').map(f=>f.resource))];
    const next={};
    await Promise.all(wanted.map(async resource=>{
      try{
        const endpoint=resource==='post-offices'?'/backoffice/post-offices':`${base}${resource}`;
        const result=await apiRequest(`${endpoint}?page=1&limit=200`);
        next[resource]=unwrap(result).map(item=>({id:item.id,label:[item.name_en||item.post_office_name_en||item.official_code||item.station_number, item.name_ta].filter(Boolean).join(' / ')||`Record #${item.id}`}));
      }catch{next[resource]=[];}
    }));
    setLookups(old=>({...old,...next}));
  };
  const openCreate=()=>{const initial={};cfg.fields.forEach(f=>{initial[f.name]=f.defaultValue??'';});setForm(initial);setModal({mode:'create'});setNotice('');loadLookups(cfg.fields);};
  const openEdit=async(row)=>{
    setError('');
    try{const detail=await apiRequest(`${endpointFor(cfg)}/${row.id}`);const data=detail?.data||detail?.record||detail;setForm({...data});setModal({mode:'edit',id:row.id});loadLookups(cfg.fields);}
    catch(e){setForm({...row});setModal({mode:'edit',id:row.id});loadLookups(cfg.fields);setNotice(`Detail endpoint unavailable; editing values from the list. ${e.message}`);}
  };
  const openView=async(row)=>{
    try{const detail=await apiRequest(`${endpointFor(cfg)}/${row.id}`);setModal({mode:'view',record:detail?.data||detail?.record||detail});}
    catch(e){setModal({mode:'view',record:row});setNotice(e.message);}
  };
  const save=async(e)=>{
    e.preventDefault();setSaving(true);setError('');
    const payload={};
    cfg.fields.forEach(f=>{let v=form[f.name];if(f.type==='number'||f.type==='lookup')v=v===''?null:Number(v);if(f.type==='checkbox')v=Boolean(v);if(v!==''&&v!==undefined&&v!==null)payload[f.name]=v;else if(f.required)payload[f.name]=v;});
    try{
      if(modal.mode==='create')await apiRequest(`${endpointFor(cfg)}`,{method:'POST',body:JSON.stringify(payload)});
      else await apiRequest(`${endpointFor(cfg)}/${modal.id}`,{method:'PUT',body:JSON.stringify(payload)});
      setModal(null);setNotice(`${cfg.title} ${modal.mode==='create'?'created':'updated'} successfully.`);await load();
    }catch(err){setError(err.message||'Save failed.');}
    finally{setSaving(false);}
  };
  const pages=Math.max(1,Math.ceil(total/limit));
  const viewRecord=modal?.record;
  return <section className="geo-page">
    <div className="geo-heading"><div><div className="page-eyebrow">MASTER DATA / GEOGRAPHY</div><h1>{cfg.title}</h1><p>Manage geography records using the AK360 back-office API.</p></div><button className="geo-primary" onClick={openCreate}><Plus size={16}/> Add {cfg.title.replace(/s$/,'')}</button></div>
<div className="geo-toolbar"><div className="geo-search"><Search size={17}/><input value={search} placeholder={`Search ${cfg.title.toLowerCase()}...`} onChange={e=>{setSearch(e.target.value);setPage(1);}}/></div>{cfg.filters?.includes('active')&&<select value={active} onChange={e=>{setActive(e.target.value);setPage(1);}}><option value="">All activity</option><option value="true">Active</option><option value="false">Inactive</option></select>}{cfg.filters?.includes('verification')&&<select value={verification} onChange={e=>{setVerification(e.target.value);setPage(1);}}><option value="">All verification</option>{STATUS.map(s=><option key={s} value={s}>{human(s)}</option>)}</select>}<CsvExportButton rows={rows} columns={cfg.columns} filename="ak360-list.csv"/><button className="geo-icon-btn" onClick={load} title="Refresh"><RefreshCw size={16}/></button></div>
    {notice&&<div className="geo-notice"><CheckCircle2 size={16}/>{notice}<button onClick={()=>setNotice('')}><X size={14}/></button></div>}
    {error&&<div className="geo-error"><AlertCircle size={16}/>{error}<button onClick={load}>Retry</button></div>}
    <div className="geo-table-wrap"><table className="geo-table"><thead><tr>{cfg.columns.map(c=><th key={c}>{human(c)}</th>)}<th className="geo-actions-head">Actions</th></tr></thead><tbody>
      {loading?<TableLoadingRows colSpan={cfg.columns.length+1}/>:rows.length===0?<tr><td colSpan={cfg.columns.length+1} className="geo-state"><MapPinned size={22}/><strong>No records found</strong><span>Try changing the search or filters.</span></td></tr>:rows.map((row,i)=><tr key={row.id??i}>{cfg.columns.map(c=><td key={c}>{c==='is_active'?<span className={`geo-status ${row[c]?'is-active':'is-inactive'}`}>{row[c]?'Active':'Inactive'}</span>:c==='verification_status'?<span className={`geo-status ${row[c]==='verified'?'is-active':'is-pending'}`}>{human(row[c])}</span>:String(row[c]??'—')}</td>)}<td><div className="geo-row-actions"><button onClick={()=>openView(row)} title="View"><Eye size={15}/></button><button onClick={()=>openEdit(row)} title="Edit"><Pencil size={15}/></button>{cfg.fields.some(f=>f.name==='is_active')&&<ArchiveAction endpoint={endpointFor(cfg)} record={row} recordLabel={`record #${row.id}`} onArchived={load}/> }</div></td></tr>)}
    </tbody></table></div>
    <div className="geo-pagination"><span>Showing {rows.length?((page-1)*limit+1):0}–{Math.min(page*limit,total)} of {total}</span><div><button disabled={page<=1||loading} onClick={()=>setPage(p=>p-1)}><ChevronLeft size={16}/></button><span>{page}</span><button disabled={page>=pages||loading} onClick={()=>setPage(p=>p+1)}><ChevronRight size={16}/></button></div></div>
    {modal&&<div className="geo-modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setModal(null);}}><div className="geo-modal"><div className="geo-modal-head"><div><span className="page-eyebrow">GEOGRAPHY MASTER</span><h2>{modal.mode==='view'?'Record details':`${modal.mode==='create'?'Create':'Edit'} ${cfg.title}`}</h2></div><button onClick={()=>setModal(null)}><X size={19}/></button></div>
      {modal.mode==='view'?<RecordDetails record={viewRecord} exclude={["created_by","updated_by"]}/>:
      <form onSubmit={save}><div className="geo-form-grid">{cfg.fields.map(f=><Field key={f.name} field={f} lookupOptions={lookups[f.resource]||[]} value={form[f.name]} onChange={v=>setForm(old=>({...old,[f.name]:v}))}/>)}</div>{error&&<div className="geo-error">{error}</div>}<div className="geo-modal-footer"><button type="button" className="geo-secondary" onClick={()=>setModal(null)}>Cancel</button><button className="geo-primary" disabled={saving}>{saving?<><span className="spinner"/> Saving…</>:modal.mode==='create'?'Create record':'Save changes'}</button></div></form>}
      {modal.mode==='view'&&<div className="geo-modal-footer"><button className="geo-secondary" onClick={()=>setModal(null)}>Close</button></div>}
    </div></div>}
  </section>;
}
