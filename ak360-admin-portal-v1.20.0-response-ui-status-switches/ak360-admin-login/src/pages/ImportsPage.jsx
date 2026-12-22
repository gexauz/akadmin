import React from 'react';
import CsvExportButton, { statusTone } from '../components/CsvExportButton';
import TableLoadingRows from '../components/TableLoadingRows';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, Download, Eye, FileSpreadsheet, RefreshCw, Search, Upload, X } from 'lucide-react';
import { API_BASE_URL, apiRequest, getToken } from '../api/client';

const DOMAINS = ['geography', 'pin', 'offices', 'members'];
const STATUSES = ['uploaded', 'mapped', 'validated', 'pending_approval', 'approved', 'committed', 'failed', 'cancelled'];
const ROW_STATUSES = ['pending', 'valid', 'invalid', 'duplicate', 'committed', 'skipped'];
const unwrap = r => Array.isArray(r) ? r : r?.data?.items || r?.data?.rows || r?.items || r?.rows || r?.data || r?.records || [];
const totalOf = (r, rows) => Number(r?.meta?.total ?? r?.pagination?.total ?? r?.total ?? rows.length);
const human = s => String(s ?? '—').replaceAll('_', ' ').replace(/\b\w/g, c => c.toUpperCase());

function parseCSV(text) {
  const lines = []; let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i], next = text[i + 1];
    if (ch === '"' && quoted && next === '"') { cell += '"'; i++; }
    else if (ch === '"') quoted = !quoted;
    else if (ch === ',' && !quoted) { row.push(cell); cell = ''; }
    else if ((ch === '\n' || ch === '\r') && !quoted) { if (ch === '\r' && next === '\n') i++; row.push(cell); if (row.some(v => v.trim())) lines.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  row.push(cell); if (row.some(v => v.trim())) lines.push(row);
  if (lines.length < 2) throw new Error('The CSV must contain a header row and at least one data row.');
  const headers = lines[0].map((h, i) => h.trim() || `column_${i + 1}`);
  return lines.slice(1).map(cells => Object.fromEntries(headers.map((h, i) => [h, cells[i] ?? ''])));
}

export default function ImportsPage() {
  const [jobs, setJobs] = useState([]), [page, setPage] = useState(1), [total, setTotal] = useState(0);
  const [search, setSearch] = useState(''), [status, setStatus] = useState(''), [domain, setDomain] = useState('');
  const [loading, setLoading] = useState(true), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [selected, setSelected] = useState(null), [rows, setRows] = useState([]), [errors, setErrors] = useState([]), [childView, setChildView] = useState('rows');
  const [uploadOpen, setUploadOpen] = useState(false), [file, setFile] = useState(null), [uploadForm, setUploadForm] = useState({ target_domain: 'geography', template_version: 'v1', notes: '' });
  const [mappingText, setMappingText] = useState('{}'), [mappingOpen, setMappingOpen] = useState(false), [actionNotes, setActionNotes] = useState(''), [busy, setBusy] = useState(false);
  const limit = 10;

  const loadJobs = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const q = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (search.trim()) q.set('search', search.trim()); if (status) q.set('status', status); if (domain) q.set('target_domain', domain);
      const result = await apiRequest(`/backoffice/imports?${q}`); const list = unwrap(result);
      setJobs(list); setTotal(totalOf(result, list));
    } catch (e) { setJobs([]); setTotal(0); setError(e.message || 'Unable to load import jobs.'); }
    finally { setLoading(false); }
  }, [page, search, status, domain]);
  useEffect(() => { loadJobs(); }, [loadJobs]);

  const loadChild = async (id, view = 'rows') => {
    setChildView(view); setRows([]); setErrors([]);
    try {
      const result = await apiRequest(`/backoffice/imports/${id}/${view}?page=1&limit=50`);
      const list = unwrap(result); view === 'rows' ? setRows(list) : setErrors(list);
    } catch (e) { setError(e.message || `Unable to load import ${view}.`); }
  };
  const openJob = async job => {
    setError(''); setSelected(job); setActionNotes('');
    try { const detail = await apiRequest(`/backoffice/imports/${job.id}`); setSelected(detail?.data || detail?.job || detail); }
    catch { /* Keep the collection record if detail is unavailable. */ }
    await loadChild(job.id, 'rows');
  };

  const upload = async e => {
    e.preventDefault(); if (!file) { setError('Choose a CSV or JSON file first.'); return; }
    setBusy(true); setError('');
    try {
      const raw = await file.text();
      let parsed;
      if (file.name.toLowerCase().endsWith('.json')) { parsed = JSON.parse(raw); if (!Array.isArray(parsed)) throw new Error('JSON file must contain an array of row objects.'); }
      else parsed = parseCSV(raw);
      if (!parsed.length || parsed.length > 1000) throw new Error('Import must contain between 1 and 1,000 data rows.');
      if (!parsed.every(x => x && typeof x === 'object' && !Array.isArray(x))) throw new Error('Every import row must be a JSON object.');
      const payload = { target_domain: uploadForm.target_domain, template_version: uploadForm.template_version || undefined, file_name: file.name, notes: uploadForm.notes || undefined, rows: parsed };
      const result = await apiRequest('/backoffice/imports', { method: 'POST', body: JSON.stringify(payload) });
      setUploadOpen(false); setFile(null); setNotice('Import uploaded. Review its mapping and validation before submitting for approval.'); await loadJobs();
      const job = result?.data || result?.job || result; if (job?.id) await openJob(job);
    } catch (e2) { setError(e2.message || 'Unable to upload import.'); }
    finally { setBusy(false); }
  };

  const workflow = async action => {
    if (!selected?.id) return;
    setBusy(true); setError(''); setNotice('');
    try {
      let body = action === 'mapping' ? { column_mapping: JSON.parse(mappingText), notes: actionNotes || undefined } : (action === 'validate' || action === 'submit' || action === 'approve' || action === 'cancel' || action === 'commit') ? (actionNotes ? { notes: actionNotes } : {}) : {};
      await apiRequest(`/backoffice/imports/${selected.id}${action === 'mapping' ? '/mapping' : `/${action}`}`, { method: action === 'mapping' ? 'PUT' : 'POST', body: JSON.stringify(body) });
      setNotice(`Import ${action === 'mapping' ? 'mapping saved' : `${action} request completed`}.`);
      const fresh = await apiRequest(`/backoffice/imports/${selected.id}`); setSelected(fresh?.data || fresh?.job || fresh);
      await loadChild(selected.id, childView); await loadJobs();
    } catch (e) { setError(e.message || `Unable to ${action} import.`); }
    finally { setBusy(false); }
  };

  const downloadErrorFile = async () => {
    try {
      const headers = new Headers(); const token = getToken(); if (token) headers.set('Authorization', `Bearer ${token}`);
      const response = await fetch(`${API_BASE_URL}/backoffice/imports/${selected.id}/error-file`, { headers });
      if (!response.ok) throw new Error(response.status === 404 ? 'The error file is not ready yet.' : `Download failed (${response.status}).`);
      const blob = await response.blob(), url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = `${selected.job_code || `import-${selected.id}`}-errors.csv`; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    } catch (e) { setError(e.message || 'Unable to download error file.'); }
  };

  const pageCount = Math.max(1, Math.ceil(total / limit));
  const canMap = ['uploaded', 'mapped', 'validated'].includes(selected?.status);
  const canValidate = ['mapped', 'validated'].includes(selected?.status);
  const canSubmit = selected?.status === 'validated';
  const canApprove = selected?.status === 'pending_approval';
  const canCommit = selected?.status === 'approved';
  const canCancel = selected && !['committed', 'cancelled', 'failed'].includes(selected.status);
  const counts = useMemo(() => ({ total: selected?.total_rows ?? '—', valid: selected?.valid_rows ?? '—', errors: selected?.error_rows ?? '—', duplicates: selected?.duplicate_rows ?? '—' }), [selected]);

  return <section className="geo-page">
    <div className="geo-heading"><div><div className="page-eyebrow">DATA OPERATIONS / IMPORT CENTRE</div><h1>Import Centre</h1><p>Upload structured rows, map columns, validate, submit for approval and commit approved records.</p></div><button className="geo-primary" onClick={() => { setError(''); setUploadOpen(true); }}><Upload size={16}/> New Import</button></div>
    <div className="geo-stats"><div><span>Matching jobs</span><strong>{total.toLocaleString()}</strong></div><div><span>Current page</span><strong>{page} / {pageCount}</strong></div><div><span>Supported domains</span><strong>4</strong></div></div>
    {notice && <div className="geo-notice"><CheckCircle2 size={16}/>{notice}<button onClick={() => setNotice('')}><X size={14}/></button></div>}
    {error && <div className="geo-error"><AlertCircle size={16}/>{error}<button onClick={() => setError('')}>Dismiss</button></div>}
    <div className="geo-toolbar"><div className="geo-search"><Search size={17}/><input value={search} placeholder="Search job code, domain, notes or file…" onChange={e => { setSearch(e.target.value); setPage(1); }}/></div><select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option>{STATUSES.map(s => <option key={s} value={s}>{human(s)}</option>)}</select><select value={domain} onChange={e => { setDomain(e.target.value); setPage(1); }}><option value="">All domains</option>{DOMAINS.map(d => <option key={d} value={d}>{human(d)}</option>)}</select><CsvExportButton rows={jobs} columns={['id','job_code','target_domain','file_name','status','total_rows','valid_rows','error_rows','duplicate_rows']} filename="ak360-import-jobs.csv"/><button className="geo-icon-btn" onClick={loadJobs} title="Refresh"><RefreshCw size={16}/></button></div>
    <div className="geo-table-wrap"><table className="geo-table"><thead><tr>{['id','job_code','target_domain','file_name','status','total_rows','valid_rows','error_rows','duplicate_rows'].map(c => <th key={c}>{human(c)}</th>)}<th>Actions</th></tr></thead><tbody>{loading ? <TableLoadingRows colSpan={10} label="Loading import jobs…"/> : !jobs.length ? <tr><td colSpan="10" className="geo-state"><FileSpreadsheet size={22}/><strong>No import jobs found</strong><span>Upload a CSV or JSON file to begin.</span></td></tr> : jobs.map(job => <tr key={job.id}>{['id','job_code','target_domain','file_name','status','total_rows','valid_rows','error_rows','duplicate_rows'].map(c => <td key={c}>{c === 'status' ? <span className={`geo-status ${statusTone(job[c])}`}>{human(job[c])}</span> : String(job[c] ?? '—')}</td>)}<td><div className="geo-row-actions"><button title="Open workflow" onClick={() => openJob(job)}><Eye size={15}/></button></div></td></tr>)}</tbody></table></div>
    <div className="geo-pagination"><span>Showing {jobs.length ? (page - 1) * limit + 1 : 0}–{Math.min(page * limit, total)} of {total}</span><div><button disabled={page <= 1 || loading} onClick={() => setPage(p => p - 1)}><ChevronLeft size={16}/></button><span>{page}</span><button disabled={page >= pageCount || loading} onClick={() => setPage(p => p + 1)}><ChevronRight size={16}/></button></div></div>

    {selected && <div className="geo-modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setSelected(null); }}><div className="geo-modal" style={{ maxWidth: 1080 }}><div className="geo-modal-head"><div><span className="page-eyebrow">IMPORT JOB #{selected.id}</span><h2>{selected.job_code || 'Import workflow'} <span className={`geo-status ${statusTone(selected.status)}`}>{human(selected.status)}</span></h2></div><button onClick={() => setSelected(null)}><X size={19}/></button></div>
      <div className="geo-stats">{[['Total rows',counts.total],['Valid rows',counts.valid],['Error rows',counts.errors],['Duplicate rows',counts.duplicates]].map(([label,value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
      <div className="geo-detail-grid">{['target_domain','file_name','template_version','uploaded_by','approved_by','approved_at','committed_at','notes'].filter(k => selected[k] !== undefined).map(k => <div key={k}><span>{human(k)}</span><strong>{String(selected[k] ?? '—')}</strong></div>)}</div>
      <div className="geo-modal-footer" style={{ justifyContent: 'flex-start', flexWrap: 'wrap' }}>
        {canMap && <button className="geo-secondary" onClick={() => { setMappingText(JSON.stringify(selected.column_mapping || {}, null, 2)); setMappingOpen(v => !v); }}>Column mapping</button>}
        {canValidate && <button className="geo-secondary" disabled={busy} onClick={() => workflow('validate')}>Validate rows</button>}
        {canSubmit && <button className="geo-secondary" disabled={busy} onClick={() => workflow('submit')}>Submit for approval</button>}
        {canApprove && <button className="geo-secondary" disabled={busy} onClick={() => workflow('approve')}>Approve</button>}
        {canCommit && <button className="geo-primary" disabled={busy} onClick={() => { if (window.confirm('Commit approved valid rows into the target records? This action writes records and cannot be undone here.')) workflow('commit'); }}>Commit records</button>}
        {canCancel && <button className="geo-secondary" disabled={busy} onClick={() => { if (window.confirm('Cancel this import job?')) workflow('cancel'); }}>Cancel job</button>}
        <button className="geo-secondary" onClick={downloadErrorFile}><Download size={15}/> Download error CSV</button>
      </div>
      {mappingOpen && <div className="geo-form-grid" style={{ marginTop: 14 }}><label className="geo-field geo-span"><span>Column mapping JSON (source column → API field)</span><textarea rows="5" value={mappingText} onChange={e => setMappingText(e.target.value)}/></label><label className="geo-field geo-span"><span>Workflow notes</span><input value={actionNotes} onChange={e => setActionNotes(e.target.value)} placeholder="Optional notes"/></label><button className="geo-primary" disabled={busy} onClick={() => workflow('mapping')}>Save mapping</button></div>}
      <label className="geo-field" style={{ marginTop: 12 }}><span>Workflow notes (optional)</span><input value={actionNotes} onChange={e => setActionNotes(e.target.value)} placeholder="Notes for validate / submit / approve / commit"/></label>
      <div className="geo-toolbar" style={{ marginTop: 16 }}><button className={childView === 'rows' ? 'geo-primary' : 'geo-secondary'} onClick={() => loadChild(selected.id, 'rows')}>Import rows</button><button className={childView === 'errors' ? 'geo-primary' : 'geo-secondary'} onClick={() => loadChild(selected.id, 'errors')}>Import errors</button></div>
      <div className="geo-table-wrap"><table className="geo-table"><thead><tr>{(childView === 'rows' ? ['id','row_no','row_status','validation_notes','created_at'] : ['id','row_no','error_code','error_message']).map(c => <th key={c}>{human(c)}</th>)}</tr></thead><tbody>{(childView === 'rows' ? rows : errors).length ? (childView === 'rows' ? rows : errors).map((r,i) => <tr key={r.id ?? i}>{(childView === 'rows' ? ['id','row_no','row_status','validation_notes','created_at'] : ['id','row_no','error_code','error_message']).map(c => <td key={c}>{c === 'row_status' ? <span className={`geo-status ${statusTone(r[c])}`}>{human(r[c])}</span> : typeof r[c] === 'object' ? JSON.stringify(r[c]) : String(r[c] ?? '—')}</td>)}</tr>) : <tr><td colSpan={childView === 'rows' ? 5 : 4} className="geo-state">No {childView} available.</td></tr>}</tbody></table></div>
      <div className="geo-modal-footer"><button className="geo-secondary" onClick={() => setSelected(null)}>Close</button></div>
    </div></div>}

    {uploadOpen && <div className="geo-modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setUploadOpen(false); }}><div className="geo-modal"><div className="geo-modal-head"><div><span className="page-eyebrow">IMPORT CENTRE</span><h2>Upload data file</h2></div><button onClick={() => setUploadOpen(false)}><X size={19}/></button></div><form onSubmit={upload}><div className="geo-form-grid"><label className="geo-field"><span>Target domain *</span><select required value={uploadForm.target_domain} onChange={e => setUploadForm(v => ({ ...v, target_domain: e.target.value }))}>{DOMAINS.map(d => <option key={d} value={d}>{human(d)}</option>)}</select></label><label className="geo-field"><span>Template version</span><input value={uploadForm.template_version} onChange={e => setUploadForm(v => ({ ...v, template_version: e.target.value }))}/></label><label className="geo-field geo-span"><span>CSV or JSON file *</span><input type="file" accept=".csv,.json,text/csv,application/json" required onChange={e => setFile(e.target.files?.[0] || null)}/><small>CSV headers become source column names. JSON must be an array of row objects. Maximum 1,000 rows.</small></label><label className="geo-field geo-span"><span>Notes</span><textarea rows="3" maxLength="2000" value={uploadForm.notes} onChange={e => setUploadForm(v => ({ ...v, notes: e.target.value }))}/></label></div>{error && <div className="geo-error">{error}</div>}<div className="geo-notice"><AlertCircle size={16}/>Uploading stores the rows for validation; it does not write them into master tables. Commit is a separate approved workflow step.</div><div className="geo-modal-footer"><button type="button" className="geo-secondary" onClick={() => setUploadOpen(false)}>Cancel</button><button className="geo-primary" disabled={busy}>{busy ? 'Uploading…' : 'Upload import'}</button></div></form></div></div>}
  </section>;
}
