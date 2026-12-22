import ArchiveAction from '../components/ArchiveAction';
import RecordDetails from '../components/RecordDetails';
import { useLocation } from 'react-router-dom';
import React from 'react';
import TableLoadingRows from '../components/TableLoadingRows';
import CsvExportButton, { statusTone } from '../components/CsvExportButton';
import { useCallback, useEffect, useState } from 'react';
import { Search, Plus, RefreshCw, Pencil, Eye, X, ChevronLeft, ChevronRight, AlertCircle, CheckCircle2, UsersRound } from 'lucide-react';
import { apiRequest } from '../api/client';

const VERIFY=['unknown','unverified','pending_review','verified','rejected','archived'];
const OFFICE_STATUS=['draft','active','inactive','archived'];
const APPOINTMENT_STATUS=['proposed','active','ended','cancelled','archived'];
const config={
  'office-types':{title:'Office Types',endpoint:'/backoffice/office-types',writable:true,columns:['id','code','name_en','name_ta','level_hint','is_active'],filters:[['is_active','Activity',['true','false']]],fields:[
    {name:'code',label:'Code',required:true,max:50},{name:'name_en',label:'Name (English)',required:true,max:150},{name:'name_ta',label:'Name (Tamil)',max:150},{name:'level_hint',label:'Level hint',max:50},{name:'is_active',label:'Active',type:'checkbox',required:true,defaultValue:true}]},
  offices:{title:'Offices',endpoint:'/backoffice/offices',writable:true,columns:['id','office_type_id','title_en','title_ta','location_id','represented_area_label_en'],filters:[['office_type_id','Office type','lookup:office-types'],['status','Status',OFFICE_STATUS],['verification_status','Verification',VERIFY]],fields:[
    {name:'office_type_id',label:'Office type',type:'lookup',resource:'office-types',required:true},{name:'title_en',label:'Title (English)',required:true,max:200},{name:'title_ta',label:'Title (Tamil)',max:200},{name:'location_id',label:'Location reference ID',type:'number',note:'Enter an existing location_refs ID.'},{name:'represented_area_label_en',label:'Represented area (English)',max:250},{name:'represented_area_label_ta',label:'Represented area (Tamil)',max:250},{name:'status',label:'Status',type:'select',options:OFFICE_STATUS,defaultValue:'draft'},{name:'source',label:'Source',max:100},{name:'source_ref',label:'Source reference',max:200},{name:'verification_status',label:'Verification status',type:'select',options:VERIFY,required:true,defaultValue:'unknown'}]},
  representatives:{title:'Representatives',endpoint:'/backoffice/representatives',writable:true,columns:['id','full_name_en','full_name_ta','photograph_url','official_contact_phone','official_contact_email'],filters:[['status','Status',OFFICE_STATUS],['verification_status','Verification',VERIFY]],fields:[
    {name:'full_name_en',label:'Full name (English)',required:true,max:200},{name:'full_name_ta',label:'Full name (Tamil)',max:200},{name:'photograph_url',label:'Photograph URL',max:500,note:'API accepts a URL string, not a file upload.'},{name:'official_contact_phone',label:'Official contact phone',max:30},{name:'official_contact_email',label:'Official contact email',type:'email',max:191},{name:'notes',label:'Notes',type:'textarea'},{name:'source',label:'Source',max:100},{name:'verification_status',label:'Verification status',type:'select',options:VERIFY,required:true,defaultValue:'unknown'},{name:'status',label:'Status',type:'select',options:OFFICE_STATUS,required:true,defaultValue:'draft'}]},
  appointments:{title:'Appointments',endpoint:'/backoffice/appointments',writable:true,columns:['id','office_id','representative_id','tenure_start','tenure_end','is_current'],filters:[['office_id','Office','lookup:offices'],['representative_id','Representative','lookup:representatives'],['is_current','Current appointment',['true','false']],['status','Status',APPOINTMENT_STATUS],['verification_status','Verification',VERIFY]],fields:[
    {name:'office_id',label:'Office',type:'lookup',resource:'offices',required:true},{name:'representative_id',label:'Representative',type:'lookup',resource:'representatives',required:true},{name:'tenure_start',label:'Tenure start',type:'date'},{name:'tenure_end',label:'Tenure end',type:'date'},{name:'is_current',label:'Current appointment',type:'checkbox',required:true,defaultValue:false},{name:'status',label:'Status',type:'select',options:APPOINTMENT_STATUS,defaultValue:'proposed'},{name:'official_source',label:'Official source',max:100},{name:'source_ref',label:'Source reference',max:200},{name:'verification_status',label:'Verification status',type:'select',options:VERIFY,required:true,defaultValue:'unknown'}]},
  vacancies:{title:'Vacancies',endpoint:'/backoffice/vacancies',writable:false,columns:['office_id','office_title_en','office_type','represented_area_label_en','is_vacant','verification_status'],filters:[['is_vacant','Vacancy status',['true','false']],['office_type','Office type','text'],['verification_status','Verification',VERIFY]]}
};
const unwrap=v=>v?.data?.items||v?.items||v?.data?.records||v?.records||v?.data?.results||v?.results||(Array.isArray(v?.data)?v.data:Array.isArray(v)?v:[]);
const totalOf=(v,rows)=>Number(v?.total??v?.data?.total??v?.pagination?.total??v?.meta?.total??rows.length);
const human=s=>String(s??'').replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase());
const getName=x=>[x.full_name_en,x.title_en,x.name_en,x.code,x.representative_name,x.office_title_en].find(Boolean)||`Record #${x.id}`;

function InputField({field,value,onChange,options=[]}){
  if(field.type==='checkbox'&&field.name==='is_active')return <label className="active-switch-field"><span className="active-switch-copy"><strong>{field.label||'Account status'}</strong><small>{value?'Active — enabled and available':'Inactive — disabled and unavailable'}</small></span><input className="active-switch-input" type="checkbox" role="switch" aria-label={field.label||'Active status'} checked={!!value} onChange={e=>onChange(e.target.checked)}/></label>;
  if(field.type==='checkbox')return <label className="geo-check"><input type="checkbox" checked={!!value} onChange={e=>onChange(e.target.checked)}/><span>{field.label}</span></label>;
  if(field.type==='select'||field.type==='lookup')return <label className="geo-field"><span>{field.label}{field.required?' *':''}</span><select required={field.required} value={value??''} onChange={e=>onChange(e.target.value)}><option value="">Select {field.label.toLowerCase()}</option>{(field.options||options).map(o=>typeof o==='string'?<option key={o} value={o}>{human(o)}</option>:<option key={o.id} value={o.id}>{o.label}</option>)}</select>{field.note&&<small>{field.note}</small>}</label>;
  return <label className={`geo-field ${field.type==='textarea'?'geo-span':''}`}><span>{field.label}{field.required?' *':''}</span>{field.type==='textarea'?<textarea rows="3" value={value??''} onChange={e=>onChange(e.target.value)}/>:<input type={field.type==='number'?'number':field.type==='date'?'date':field.type==='email'?'email':'text'} maxLength={field.max} required={field.required} value={value??''} onChange={e=>onChange(e.target.value)}/>}{field.note&&<small>{field.note}</small>}</label>;
}

export default function RepresentativesPage(){
  const location = useLocation();
  const route=location.pathname.split('/').filter(Boolean).at(-1)||'representatives';
  const cfg=config[route]||config.representatives;
  const [rows,setRows]=useState([]),[page,setPage]=useState(1),[limit]=useState(10),[total,setTotal]=useState(0);
  const [search,setSearch]=useState(''),[filters,setFilters]=useState({});
  const [loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState('');
  const [modal,setModal]=useState(null),[form,setForm]=useState({}),[saving,setSaving]=useState(false),[lookups,setLookups]=useState({});
  const filterKey=JSON.stringify(filters);
  const load=useCallback(async()=>{
    setLoading(true);setError('');
    try{const q=new URLSearchParams({page:String(page),limit:String(limit)});if(search.trim())q.set('search',search.trim());if(cfg.fields?.some(f=>f.name==='is_active'))q.set('is_active','true');Object.entries(JSON.parse(filterKey)).forEach(([k,v])=>{if(v!=='')q.set(k,v);});
      const result=await apiRequest(`${cfg.endpoint}?${q.toString()}`);const data=unwrap(result);setRows(data);setTotal(totalOf(result,data));
    }catch(e){setRows([]);setTotal(0);setError(e.message||'Unable to load records.');}finally{setLoading(false);}
  },[cfg.endpoint,page,limit,search,filterKey]);
  useEffect(()=>{load();},[load]);
  const loadLookups=async(fields)=>{
    const resources=[...new Set((fields||[]).filter(f=>f.type==='lookup').map(f=>f.resource))],next={};
    await Promise.all(resources.map(async resource=>{try{const endpoint=config[resource]?.endpoint||`/backoffice/${resource}`;const result=await apiRequest(`${endpoint}?page=1&limit=200`);next[resource]=unwrap(result).map(x=>({id:x.id,label:getName(x)}));}catch{next[resource]=[];}}));
    setLookups(old=>({...old,...next}));
  };
  useEffect(()=>{if(cfg.filters.some(f=>String(f[2]).startsWith('lookup:')))loadLookups(cfg.filters.filter(f=>String(f[2]).startsWith('lookup:')).map(f=>({type:'lookup',resource:f[2].slice(7)})));},[cfg]);
  const openCreate=()=>{const initial={};(cfg.fields||[]).forEach(f=>initial[f.name]=f.defaultValue??'');setForm(initial);setModal({mode:'create'});setError('');setNotice('');loadLookups(cfg.fields||[]);};
  const openDetail=async(row)=>{setError('');if(!cfg.writable){setModal({mode:'view',record:row});return;}try{const result=await apiRequest(`${cfg.endpoint}/${row.id}`);setModal({mode:'view',record:result?.data||result?.record||result});}catch(e){setModal({mode:'view',record:row});setNotice(`Showing list data. ${e.message}`);}};
  const openEdit=async(row)=>{setError('');try{const result=await apiRequest(`${cfg.endpoint}/${row.id}`);setForm({...result?.data||result?.record||result});}catch(e){setForm({...row});setNotice(`Detail endpoint unavailable; using list data. ${e.message}`);}setModal({mode:'edit',id:row.id});loadLookups(cfg.fields||[]);};
  const save=async e=>{e.preventDefault();setSaving(true);setError('');const payload={};(cfg.fields||[]).forEach(f=>{let v=form[f.name];if(f.type==='number'||f.type==='lookup')v=v===''||v==null?null:Number(v);if(f.type==='checkbox')v=Boolean(v);if(v!==''&&v!==undefined&&v!==null)payload[f.name]=v;else if(f.required)payload[f.name]=v;});
    try{await apiRequest(modal.mode==='create'?cfg.endpoint:`${cfg.endpoint}/${modal.id}`,{method:modal.mode==='create'?'POST':'PUT',body:JSON.stringify(payload)});setModal(null);setNotice(`${cfg.title} ${modal.mode==='create'?'created':'updated'} successfully.`);await load();}
    catch(e){setError(e.message||'Unable to save record.');}finally{setSaving(false);}
  };
  const pages=Math.max(1,Math.ceil(total/limit)),view=modal?.record;
  return <section className="geo-page">
    <div className="geo-heading"><div><div className="page-eyebrow">DIRECTORY / REPRESENTATIVES & OFFICES</div><h1>{cfg.title}</h1><p>{cfg.writable?'Manage records through the AK360 back-office API.':'Read-only view of active office vacancies.'}</p></div>{cfg.writable&&<button className="geo-primary" onClick={openCreate}><Plus size={16}/> Add {cfg.title.replace(/s$/,'')}</button>}</div>
<div className="geo-toolbar"><div className="geo-search"><Search size={17}/><input value={search} placeholder={`Search ${cfg.title.toLowerCase()}...`} onChange={e=>{setSearch(e.target.value);setPage(1);}}/></div>{cfg.filters.map(([name,title,values])=>values==='text'?<input key={name} className="geo-filter-text" aria-label={title} placeholder={title} value={filters[name]||''} onChange={e=>{setFilters(v=>({...v,[name]:e.target.value}));setPage(1);}}/>:<select key={name} value={filters[name]||''} onChange={e=>{setFilters(v=>({...v,[name]:e.target.value}));setPage(1);}}><option value="">All {title.toLowerCase()}</option>{Array.isArray(values)?values.map(v=><option key={v} value={v}>{human(v)}</option>):(lookups[values.slice(7)]||[]).map(v=><option key={v.id} value={v.id}>{v.label}</option>)}</select>)}<CsvExportButton rows={rows} columns={cfg.columns} filename="ak360-list.csv"/><button className="geo-icon-btn" onClick={load} title="Refresh"><RefreshCw size={16}/></button></div>
    {notice&&<div className="geo-notice"><CheckCircle2 size={16}/>{notice}<button onClick={()=>setNotice('')}><X size={14}/></button></div>}{error&&<div className="geo-error"><AlertCircle size={16}/>{error}<button onClick={load}>Retry</button></div>}
    <div className="geo-table-wrap"><table className="geo-table"><thead><tr>{cfg.columns.map(c=><th key={c}>{human(c)}</th>)}<th className="geo-actions-head">Actions</th></tr></thead><tbody>
      {loading?<TableLoadingRows colSpan={cfg.columns.length+1}/>:rows.length===0?<tr><td colSpan={cfg.columns.length+1} className="geo-state"><UsersRound size={22}/><strong>No records found</strong><span>Try changing the search or filters.</span></td></tr>:rows.map((row,i)=><tr key={row.id??row.office_id??i}>{cfg.columns.map(c=><td key={c}>{typeof row[c]==='boolean'?<span className={`geo-status ${row[c]?'is-active':'is-inactive'}`}>{row[c]?'Yes':'No'}</span>:c==='verification_status'||c==='status'?<span className={`geo-status ${statusTone(row[c])}`}>{human(row[c])}</span>:String(row[c]??'—')}</td>)}<td><div className="geo-row-actions"><button onClick={()=>openDetail(row)} title="View"><Eye size={15}/></button>{cfg.writable&&<button onClick={()=>openEdit(row)} title="Edit"><Pencil size={15}/></button>}{cfg.fields.some(f=>f.name==='is_active')&&<ArchiveAction endpoint={cfg.endpoint} record={row} recordLabel={`record #${row.id}`} onArchived={load}/> }</div></td></tr>)}
    </tbody></table></div>
    <div className="geo-pagination"><span>Showing {rows.length?(page-1)*limit+1:0}–{Math.min(page*limit,total)} of {total}</span><div><button disabled={page<=1||loading} onClick={()=>setPage(p=>p-1)}><ChevronLeft size={16}/></button><span>{page}</span><button disabled={page>=pages||loading} onClick={()=>setPage(p=>p+1)}><ChevronRight size={16}/></button></div></div>
    {modal&&<div className="geo-modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setModal(null);}}><div className="geo-modal"><div className="geo-modal-head"><div><span className="page-eyebrow">REPRESENTATIVES & OFFICES</span><h2>{modal.mode==='view'?'Record details':`${modal.mode==='create'?'Create':'Edit'} ${cfg.title}`}</h2></div><button onClick={()=>setModal(null)}><X size={19}/></button></div>
      {modal.mode==='view'?<RecordDetails record={view}/>:<form onSubmit={save}><div className="geo-form-grid">{cfg.fields.map(f=><InputField key={f.name} field={f} value={form[f.name]} options={lookups[f.resource]||[]} onChange={v=>setForm(old=>({...old,[f.name]:v}))}/>)}</div>{error&&<div className="geo-error">{error}</div>}<div className="geo-modal-footer"><button type="button" className="geo-secondary" onClick={()=>setModal(null)}>Cancel</button><button className="geo-primary" disabled={saving}>{saving?'Saving…':modal.mode==='create'?'Create record':'Save changes'}</button></div></form>}
      {modal.mode==='view'&&<div className="geo-modal-footer"><button className="geo-secondary" onClick={()=>setModal(null)}>Close</button></div>}
    </div></div>}
  </section>;
}
