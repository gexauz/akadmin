import ArchiveAction from '../components/ArchiveAction';
import React from 'react';
import TableLoadingRows from '../components/TableLoadingRows';
import CsvExportButton from '../components/CsvExportButton';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AlertCircle, ChevronLeft, ChevronRight, Eye, Plus, RefreshCw, Search, Shield, Users, X } from 'lucide-react';
import { apiRequest } from '../api/client';

const LIMIT = 10;
const unwrap = r => Array.isArray(r) ? r : r?.data?.items || r?.data?.rows || r?.items || r?.rows || r?.data?.users || r?.users || r?.data?.roles || r?.roles || r?.data || [];
const totalOf = (r, rows) => Number(r?.meta?.total ?? r?.pagination?.total ?? r?.total ?? rows.length);
const human = s => String(s ?? '—').replaceAll('_',' ').replaceAll('-',' ').replace(/\b\w/g,c=>c.toUpperCase());
const value = v => v == null || v === '' ? '—' : typeof v === 'object' ? JSON.stringify(v) : String(v);
const resourceConfig = {
  users: { title:'Users', description:'Manage back-office accounts, account status, role assignments and geographic access scopes.', columns:['id','username','email','mobile','full_name_en','full_name_ta'], endpoint:'/backoffice/users' },
  roles: { title:'Roles', description:'Read-only role catalogue returned by the authenticated role API, including the permissions attached to each role.', columns:['id','code','name_en','name_ta','description','is_system'], endpoint:'/backoffice/roles' },
  permissions: { title:'Permissions', description:'Read-only permission catalogue derived from the permissions included with the role response. No standalone permissions endpoint is specified in the API contract.', columns:['id','code','module','action','description'], endpoint:'/backoffice/roles' },
  'role-permissions': { title:'Role Permissions', description:'Read-only mapping of roles to their attached permissions.', columns:['role_id','permission_id','role_code','permission_code'] },
  'user-roles': { title:'User Roles', description:'Read-only view of role assignments returned with users.', columns:['user_id','role_id','username','role_name','assigned_at','assigned_by'] },
  'user-access-scopes': { title:'User Access Scopes', description:'Read-only view of user scopes returned with user records.', columns:['id','user_id','username','scope_type','scope_ref_id','created_at'] }
};
const emptyForm = () => ({username:'',password:'',full_name_en:'',full_name_ta:'',email:'',mobile:'',is_active:true});

export default function AccessControlPage(){
  const { resource } = useParams();
  const key = resourceConfig[resource] ? resource : 'users';
  const config = resourceConfig[key];
  const [rows,setRows] = useState([]), [total,setTotal] = useState(0), [page,setPage] = useState(1);
  const [search,setSearch] = useState(''), [activeFilter,setActiveFilter] = useState(''), [loading,setLoading] = useState(true), [error,setError] = useState(''), [notice,setNotice] = useState('');
  const [roles,setRoles] = useState([]), [modal,setModal] = useState(false), [selected,setSelected] = useState(null), [form,setForm] = useState(emptyForm()), [saving,setSaving] = useState(false);
  const [roleIds,setRoleIds] = useState([]), [scopes,setScopes] = useState([]), [detailTab,setDetailTab] = useState('profile');
  const isUser = key === 'users';
  const loadRoles = useCallback(async()=>{ try { const r=await apiRequest('/backoffice/roles'); const list=unwrap(r); setRoles(Array.isArray(list)?list:[]); } catch(e){ setRoles([]); } },[]);
  const load = useCallback(async(next=1)=>{
    setLoading(true); setError(''); setNotice('');
    try{
      let list=[], result;
      if(key==='users'){
        const q=new URLSearchParams({page:String(next),limit:String(LIMIT)}); if(search.trim())q.set('search',search.trim()); if(activeFilter!=='')q.set('is_active',activeFilter);
        result=await apiRequest(`/backoffice/users?${q}`); list=unwrap(result);
      } else if(key==='roles' || key==='permissions'){
        result=await apiRequest('/backoffice/roles'); list=unwrap(result);
        if(key==='permissions'){
          const map=new Map(); (Array.isArray(list)?list:[]).forEach(role=>(role.permissions||[]).forEach(p=>{const id=p.id??p.code; if(id!=null)map.set(String(id),{...p,id:p.id??id});}));
          list=[...map.values()]; if(search.trim())list=list.filter(x=>JSON.stringify(x).toLowerCase().includes(search.toLowerCase()));
        }
        if(search.trim() && key==='roles')list=list.filter(x=>JSON.stringify(x).toLowerCase().includes(search.toLowerCase()));
      } else if(key==='role-permissions') {
        result=await apiRequest('/backoffice/roles'); const roleList=unwrap(result); const flat=[];
        (Array.isArray(roleList)?roleList:[]).forEach(role=>(role.permissions||[]).forEach(p=>flat.push({role_id:role.id,permission_id:p.id??p.code,role_code:role.code,permission_code:p.code||p.name||p.id})));
        list=flat.filter(x=>!search.trim()||JSON.stringify(x).toLowerCase().includes(search.toLowerCase()));
      } else {
        const q=new URLSearchParams({page:String(next),limit:String(LIMIT)}); if(search.trim())q.set('search',search.trim());
        result=await apiRequest(`/backoffice/users?${q}`); const users=unwrap(result); const flat=[];
        (Array.isArray(users)?users:[]).forEach(u=>{
          const uid=u.id, uname=u.username||u.full_name_en||`User ${uid}`;
          if(key==='user-roles') (u.roles||u.role_assignments||[]).forEach(x=>flat.push({user_id:uid,username:uname,role_id:x.id??x.role_id,role_name:x.name_en||x.name||x.code||x.role_name,role_code:x.code,assigned_at:x.assigned_at,assigned_by:x.assigned_by}));
          if(key==='user-access-scopes') (u.scopes||u.access_scopes||[]).forEach(x=>flat.push({id:x.id,user_id:uid,username:uname,scope_type:x.scope_type,scope_ref_id:x.scope_ref_id,created_at:x.created_at}));
        });
        list=flat;
      }
      const safe=Array.isArray(list)?list:[]; setRows(safe); setTotal(key==='users'||key==='user-roles'||key==='user-access-scopes'?totalOf(result,safe):safe.length); setPage(next);
    }catch(e){setRows([]);setTotal(0);setError(e.message||'Unable to load access-control data.');}
    finally{setLoading(false);}
  },[key,search,activeFilter]);
  useEffect(()=>{load(1);},[load]);
  useEffect(()=>{loadRoles();},[loadRoles]);
  const pages=Math.max(1,Math.ceil(total/LIMIT));
  const openCreate=()=>{setSelected(null);setForm(emptyForm());setRoleIds([]);setScopes([]);setDetailTab('profile');setModal(true);};
  const openEdit=async row=>{
    setError(''); setNotice('');
    try{const r=await apiRequest(`/backoffice/users/${row.id}`);const u=r?.data?.user||r?.user||r?.data||r;setSelected(u);setForm({...emptyForm(),...u,password:''});setRoleIds((u.roles||[]).map(x=>Number(x.id??x.role_id)).filter(Number.isFinite));setScopes((u.scopes||u.access_scopes||[]).map(x=>({scope_type:x.scope_type,scope_ref_id:x.scope_ref_id??''})));setDetailTab('profile');setModal(true);}
    catch(e){setError(e.message||'Unable to load user details.');}
  };
  const save=async e=>{
    e.preventDefault();setSaving(true);setError('');setNotice('');
    try{
      const body={username:form.username,full_name_en:form.full_name_en,full_name_ta:form.full_name_ta,email:form.email,mobile:form.mobile,is_active:Boolean(form.is_active)};
      if(form.password)body.password=form.password;
      if(!selected){body.password=form.password;body.role_ids=roleIds;body.scopes=scopes.filter(s=>s.scope_type).map(s=>s.scope_type==='statewide'?{scope_type:'statewide'}:{scope_type:s.scope_type,scope_ref_id:Number(s.scope_ref_id)});await apiRequest('/backoffice/users',{method:'POST',body:JSON.stringify(body)});}
      else{await apiRequest(`/backoffice/users/${selected.id}`,{method:'PUT',body:JSON.stringify(body)});await apiRequest(`/backoffice/users/${selected.id}/roles`,{method:'PUT',body:JSON.stringify({role_ids:roleIds})});await apiRequest(`/backoffice/users/${selected.id}/scopes`,{method:'PUT',body:JSON.stringify({scopes:scopes.filter(s=>s.scope_type).map(s=>s.scope_type==='statewide'?{scope_type:'statewide'}:{scope_type:s.scope_type,scope_ref_id:Number(s.scope_ref_id)})})});}
      setModal(false);setNotice(selected?'User updated successfully.':'User created successfully.');await load(1);
    }catch(e){setError(e.message||'Unable to save user. Check the fields and permissions.');}
    finally{setSaving(false);}
  };
  const addScope=()=>setScopes(v=>[...v,{scope_type:'statewide',scope_ref_id:''}]);
  const tableRows=useMemo(()=>rows,[rows]);
  return <section className="geo-page">
    <div className="geo-heading"><div><div className="page-eyebrow">SECURITY / ACCESS CONTROL</div><h1>{config.title}</h1><p>{config.description}</p></div><div style={{display:'flex',gap:8}}>{isUser&&<button className="geo-primary" onClick={openCreate}><Plus size={15}/> Create user</button>}<CsvExportButton rows={tableRows} columns={config.columns} filename="ak360-access-control.csv"/><button className="geo-secondary" onClick={()=>load(1)} disabled={loading}><RefreshCw size={15}/> Refresh</button></div></div>
    <div className="geo-stats"><div><span>{isUser?'Matching users':'Records'}</span><strong>{total.toLocaleString()}</strong></div><div><span>Current page</span><strong>{page} / {pages}</strong></div><div><span>Access mode</span><strong className="geo-api">{isUser?'API managed':'Read only'}</strong></div></div>
    {notice&&<div className="geo-notice">{notice}<button onClick={()=>setNotice('')}>Dismiss</button></div>}{error&&<div className="geo-error"><AlertCircle size={16}/>{error}<button onClick={()=>load(page)}>Retry</button></div>}
    <div className="geo-toolbar"><div className="geo-search"><Search size={16}/><input value={search} placeholder={`Search ${config.title.toLowerCase()}…`} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>e.key==='Enter'&&load(1)}/></div>{isUser&&<select value={activeFilter} onChange={e=>setActiveFilter(e.target.value)}><option value="">All account statuses</option><option value="true">Active</option><option value="false">Inactive</option></select>}<button className="geo-icon-btn" title="Apply search" onClick={()=>load(1)}><Search size={15}/></button></div>
    <div className="geo-table-wrap"><table className="geo-table"><thead><tr>{config.columns.map(c=><th key={c}>{human(c)}</th>)}{isUser&&<th className="geo-actions-head">Manage</th>}</tr></thead><tbody>{loading?<TableLoadingRows colSpan={config.columns.length+(isUser?1:0)} label="Loading access-control records…"/>:!tableRows.length?<tr><td className="geo-state" colSpan={config.columns.length+(isUser?1:0)}>No records found. The API may return an empty result or the account may not have permission.</td></tr>:tableRows.map((row,i)=><tr key={`${row.id??row.user_id??i}-${i}`}>{config.columns.map(c=><td key={c}>{c==='is_active'?<span className={`geo-status ${row[c]?'is-active':'is-inactive'}`}>{row[c]?'Active':'Inactive'}</span>:value(row[c])}</td>)}{isUser&&<td><div className="geo-row-actions"><button title="View and manage user" onClick={()=>openEdit(row)}><Eye size={14}/></button><ArchiveAction endpoint="/backoffice/users" record={row} recordLabel={`user ${row.username||row.id}`} onArchived={()=>load(page)}/></div></td>}</tr>)}</tbody></table></div>
    <div className="geo-pagination"><span>Showing {rows.length?(page-1)*LIMIT+1:0}–{Math.min(page*LIMIT,total)} of {total}</span><div><button disabled={page<=1||loading} onClick={()=>load(page-1)}><ChevronLeft size={16}/></button><span>{page}</span><button disabled={page>=pages||loading} onClick={()=>load(page+1)}><ChevronRight size={16}/></button></div></div>
    {modal&&<div className="geo-modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&!saving&&setModal(false)}><section className="geo-modal"><div className="geo-modal-head"><div><div className="page-eyebrow">USER ACCESS MANAGEMENT</div><h2>{selected?'Edit user':'Create user'}</h2></div><button onClick={()=>!saving&&setModal(false)} aria-label="Close"><X size={18}/></button></div>
      <div className="geo-tabs"><button className={detailTab==='profile'?'active':''} onClick={()=>setDetailTab('profile')}>Profile</button><button className={detailTab==='roles'?'active':''} onClick={()=>setDetailTab('roles')}>Role assignment ({roleIds.length})</button><button className={detailTab==='scopes'?'active':''} onClick={()=>setDetailTab('scopes')}>Access scopes ({scopes.length})</button></div>
      <form onSubmit={save}>{detailTab==='profile'?<div className="geo-form-grid">
        {[['username','Username',true],['password',selected?'New password (optional)':'Password',!selected],['full_name_en','Full name (English)',true],['full_name_ta','Full name (Tamil)',false],['email','Email',false],['mobile','Mobile',false]].map(([k,l,required])=><label className="geo-field" key={k}><span>{l}{required?' *':''}</span><input type={k==='password'?'password':k==='email'?'email':'text'} required={required} value={form[k]??''} onChange={e=>setForm(v=>({...v,[k]:e.target.value}))} autoComplete="off"/></label>)}
        <label className="active-switch-field geo-span"><span className="active-switch-copy"><strong>Account status</strong><small>{form.is_active?'Active — account can sign in':'Inactive — account sign-in disabled'}</small></span><input className="active-switch-input" type="checkbox" role="switch" aria-label="Account active" checked={Boolean(form.is_active)} onChange={e=>setForm(v=>({...v,is_active:e.target.checked}))}/></label>
      </div>:detailTab==='roles'?<div className="geo-access-panel"><p>Select the roles to assign. Saving replaces the user's current role assignment set. The API protects the last system administrator.</p>{roles.map(r=><label className="geo-role-option" key={r.id}><input type="checkbox" checked={roleIds.includes(Number(r.id))} onChange={e=>setRoleIds(v=>e.target.checked?[...v,Number(r.id)]:v.filter(id=>id!==Number(r.id)))}/><span><strong>{r.name_en||r.code||`Role ${r.id}`}</strong><small>{r.code||''} {r.is_system?'· System role':''}</small></span></label>)}{!roles.length&&<p>Role catalogue unavailable. Check API access and retry.</p>}</div>:<div className="geo-access-panel"><p>Scopes replace the user's current scope set. Statewide requires no reference ID; other scope types must reference an existing geography record.</p>{scopes.map((s,i)=><div className="geo-scope-row" key={i}><select value={s.scope_type} onChange={e=>setScopes(v=>v.map((x,j)=>j===i?{scope_type:e.target.value,scope_ref_id:''}:x))}><option value="statewide">Statewide</option><option value="district">District</option><option value="assembly">Assembly</option><option value="local_body">Local body</option></select>{s.scope_type!=='statewide'&&<input type="number" min="1" placeholder="Scope reference ID" value={s.scope_ref_id} onChange={e=>setScopes(v=>v.map((x,j)=>j===i?{...x,scope_ref_id:e.target.value}:x))}/>}<button type="button" className="geo-secondary" onClick={()=>setScopes(v=>v.filter((_,j)=>j!==i))}>Remove</button></div>)}<button type="button" className="geo-secondary" onClick={addScope}>+ Add scope</button></div>}
      <div className="geo-modal-footer"><button type="button" className="geo-secondary" onClick={()=>setModal(false)} disabled={saving}>Cancel</button><button type="submit" className="geo-primary" disabled={saving}>{saving?'Saving…':selected?'Save user & access':'Create user'}</button></div></form>
    </section></div>}
  </section>;
}
