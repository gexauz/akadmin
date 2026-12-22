import React from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle, CalendarDays, Database, RefreshCw, Users, Activity, UserRound,
  Flag, Upload, BarChart3, Layers3, Clock3, ChevronRight, CheckCircle2,
  AlertTriangle, XCircle, Building2, MapPin, ClipboardList
} from 'lucide-react';
import { apiRequest } from '../api/client';

const localDate = date => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
const labelOf = value => String(value ?? '').replaceAll('_',' ').replaceAll('-',' ').replace(/\b\w/g,c=>c.toUpperCase());
const numeric = value => value !== '' && value !== null && value !== undefined && Number.isFinite(Number(value));
function flattenMetrics(value,prefix=''){
  if(Array.isArray(value)) return value.flatMap((item,index)=>{
    const key=item?.label||item?.name||item?.status||`${prefix||'Item'} ${index+1}`;
    const val=item&&typeof item==='object'?(item.count??item.total??item.value??item):item;
    return val&&typeof val==='object'?flattenMetrics(val,key):[{label:labelOf(key),value:val}];
  });
  if(value&&typeof value==='object') return Object.entries(value).flatMap(([key,val])=>{
    const label=prefix?`${prefix} / ${labelOf(key)}`:labelOf(key);
    if(val&&typeof val==='object'){const direct=val.count??val.total??val.value;return direct!==undefined?[{label,value:direct}]:flattenMetrics(val,label);}
    return [{label,value:val}];
  });
  return value===undefined||value===null?[]:[{label:labelOf(prefix||'Value'),value}];
}
function firstArray(data,keys){for(const key of keys){if(Array.isArray(data?.[key]))return data[key];}return [];}
function KpiCard({title,value,icon:Icon,subtitle}){
 return <article className="dash-kpi"><div className="dash-kpi-icon"><Icon size={21}/></div><div className="dash-kpi-copy"><span>{title}</span><strong>{value===undefined?'—':Number(value).toLocaleString()}</strong><small>{subtitle}</small></div></article>;
}
function SectionTitle({icon:Icon,title,action}){return <div className="dash-section-title"><div className="dash-section-name"><Icon size={18}/><h2>{title}</h2></div>{action}</div>;}
function IssueChart({data}){
 const rows=flattenMetrics(data).filter(x=>numeric(x.value));
 const max=Math.max(1,...rows.map(x=>Number(x.value)));
 return <section className="dash-panel"><SectionTitle icon={BarChart3} title="Issue Status Overview"/>
 {rows.length?<div className="dash-bar-chart">{rows.slice(0,7).map((r,i)=><div className="dash-bar-col" key={`${r.label}-${i}`}><strong>{Number(r.value).toLocaleString()}</strong><div className="dash-bar-slot"><div className="dash-bar" style={{height:`${Math.max(4,Number(r.value)/max*100)}%`}}/></div><span>{r.label}</span></div>)}</div>:<div className="dash-empty">No issue status metrics returned by the API.</div>}</section>;
}
function CompletenessPanel({data}){
 const rows=flattenMetrics(data).filter(x=>numeric(x.value));
 return <section className="dash-panel"><SectionTitle icon={Layers3} title="Directory Completeness"/>
 {rows.length?<div className="dash-progress-list">{rows.slice(0,8).map((r,i)=>{const n=Math.max(0,Math.min(100,Number(r.value)));return <div className="dash-progress-row" key={`${r.label}-${i}`}><span>{r.label}</span><div className="dash-progress-track"><i style={{width:`${n}%`}}/></div><strong>{n}%</strong></div>;})}</div>:<div className="dash-empty">No directory completeness metrics returned by the API.</div>}</section>;
}
function ImportPanel({data}){
 const rows=flattenMetrics(data).filter(x=>numeric(x.value));
 const total=rows.reduce((sum,r)=>sum+Math.max(0,Number(r.value)),0);
 const parts=rows.slice(0,4);
 const colors=['#607889','#91a4b0','#c1cbd1','#dce2e6'];
 let cursor=0; const segments=parts.map((r,i)=>{const start=cursor;cursor+=total?Math.max(0,Number(r.value))/total*100:0;return `${colors[i]} ${start}% ${cursor}%`;});
 return <section className="dash-panel"><SectionTitle icon={Database} title="Import Quality Summary"/>
 {rows.length?<div className="dash-donut-layout"><div className="dash-donut" style={{background:`conic-gradient(${segments.join(',')})`}}><div><strong>{total.toLocaleString()}</strong><span>Total</span></div></div><div className="dash-legend">{parts.map((r,i)=><div key={r.label}><i style={{background:colors[i]}}/><span>{r.label}</span><strong>{Number(r.value).toLocaleString()}</strong></div>)}</div></div>:<div className="dash-empty">No import quality metrics returned by the API.</div>}</section>;
}
function ActivityTable({rows}){
 return <section className="dash-panel dash-activity-panel"><SectionTitle icon={Clock3} title="Recent Activity"/>
 {rows.length?<div className="dash-table-scroll"><table className="dash-activity-table"><thead><tr><th>Activity</th><th>Module</th><th>User</th><th>Date</th><th>Status</th></tr></thead><tbody>{rows.slice(0,8).map((r,i)=><tr key={r.id??i}><td>{r.description||r.activity||r.message||r.action||'—'}</td><td>{labelOf(r.module||r.resource||'—')}</td><td>{r.user_name||r.user||r.actor||'—'}</td><td>{r.created_at||r.date||r.timestamp||'—'}</td><td><span className="dash-status">{labelOf(r.status||'Recorded')}</span></td></tr>)}</tbody></table></div>:<div className="dash-empty">Recent activity is not included in the dashboard API response.</div>}</section>;
}
export default function AdminDashboard(){
 const initialRange=useMemo(()=>{const to=new Date(),from=new Date();from.setDate(to.getDate()-30);return{from:localDate(from),to:localDate(to)};},[]);
 const [dateFrom,setDateFrom]=useState(initialRange.from),[dateTo,setDateTo]=useState(initialRange.to),[appliedRange,setAppliedRange]=useState(initialRange);
 const [data,setData]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const loadDashboard=useCallback(async(range=appliedRange)=>{setLoading(true);setError('');try{const q=new URLSearchParams();if(range.from)q.set('date_from',range.from);if(range.to)q.set('date_to',range.to);const result=await apiRequest(`/backoffice/dashboard?${q.toString()}`);setData(result?.data||result);}catch(e){setError(e.message||'Unable to load dashboard data.');}finally{setLoading(false);}},[appliedRange]);
 useEffect(()=>{loadDashboard(initialRange);},[]);
 function applyRange(e){e.preventDefault();if(dateFrom&&dateTo&&dateFrom>dateTo){setError('Start date must be earlier than or equal to end date.');return;}const next={from:dateFrom,to:dateTo};setAppliedRange(next);loadDashboard(next);}
 const issue=data?.issue_totals,directory=data?.directory_completeness,imports=data?.import_quality;
 const activities=firstArray(data,['recent_activity','recent_activities','activity_feed','activities']);
 const kpis=[
  {title:'Total Members',value:data?.total_members??data?.member_total??directory?.members,icon:Users,subtitle:'Current directory total'},
  {title:'Active Volunteers',value:data?.active_volunteers??data?.volunteer_total??directory?.volunteers,icon:UserRound,subtitle:'Current active count'},
  {title:'Open Issues',value:data?.open_issues??issue?.open??issue?.Open,icon:Flag,subtitle:'Current issue workload'},
  {title:'Import Jobs',value:data?.import_jobs??data?.total_import_jobs??imports?.total??imports?.jobs,icon:Upload,subtitle:'Import activity in response'}
 ].filter(k=>numeric(k.value));
 return <div className="dashboard-page dash-modern">
  <div className="dash-topline"><div><div className="page-eyebrow">OVERVIEW / DASHBOARD</div><h1>Dashboard</h1><p>Live operational summary from the AK360 API.</p></div><div className="dash-top-actions"><form className="dash-date-control" onSubmit={applyRange}><CalendarDays size={16}/><label>From<input type="date" value={dateFrom} max={dateTo||undefined} onChange={e=>setDateFrom(e.target.value)}/></label><span>–</span><label>To<input type="date" value={dateTo} min={dateFrom||undefined} onChange={e=>setDateTo(e.target.value)}/></label><button type="submit" disabled={loading}>Apply</button></form><button className="refresh-button" onClick={()=>loadDashboard(appliedRange)} disabled={loading}><RefreshCw size={15} className={loading?'spin-icon':''}/>Refresh</button></div></div>
  {error&&<div className="dashboard-error"><AlertCircle size={17}/><span>{error}</span><button type="button" onClick={()=>loadDashboard(appliedRange)}>Retry</button></div>}
  {loading&&!data&&<div className="dashboard-loading"><span className="spinner dark"/>Loading dashboard metrics…</div>}
  {kpis.length>0&&<div className="dash-kpi-grid">{kpis.map(k=><KpiCard key={k.title} {...k}/>)}</div>}
  <div className="dash-insight-grid"><IssueChart data={issue}/><CompletenessPanel data={directory}/><ImportPanel data={imports}/></div>
  <ActivityTable rows={activities}/>
  {!loading&&!error&&data&&!issue&&!directory&&!imports&&kpis.length===0&&<div className="dash-empty dash-no-data"><Activity size={19}/>The dashboard API returned no recognized dashboard metrics. Check the response payload mapping.</div>}
  <div className="dash-footnote"><Activity size={16}/><span>All displayed values are read from <code>GET /backoffice/dashboard</code>. Missing metrics are not replaced with sample values.</span></div>
 </div>;
}
