import React from 'react';
import CsvExportButton from '../components/CsvExportButton';
import TableLoadingRows from '../components/TableLoadingRows';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { NavLink, useParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Database, FileText, Plus, RefreshCw, Search, Settings2, X } from 'lucide-react';
import { apiRequest } from '../api/client';

const LIMIT = 10;
const resources = {
  settings: { title: 'System Settings', description: 'Manage API-backed configuration values. Create and update operations are restricted by the backend to system administrators.', icon: Settings2 },
  'backup-files': { title: 'Backup Files', description: 'Read-only listing of SQL files already present in the backend backup folder.', icon: FileText },
  'backup-hooks': { title: 'Backup & Restore Status', description: 'Record and review backup or restore status events. These hooks record status only; they do not execute database backup or restore operations.', icon: Database }
};
const unwrap = r => Array.isArray(r) ? r : r?.data?.items || r?.data?.rows || r?.items || r?.rows || r?.data?.settings || r?.settings || r?.data?.backup_files || r?.backup_files || r?.data?.files || r?.files || r?.data?.hooks || r?.hooks || r?.data || [];
const totalOf = (r, rows) => Number(r?.meta?.total ?? r?.pagination?.total ?? r?.total ?? rows.length);
const human = v => String(v ?? '—').replaceAll('_', ' ').replaceAll('-', ' ').replace(/\b\w/g, c => c.toUpperCase());
const display = v => v == null || v === '' ? '—' : typeof v === 'object' ? JSON.stringify(v, null, 2) : String(v);
const emptySetting = () => ({ setting_key: '', setting_value: '', value_type: 'string', description: '' });
const emptyHook = () => ({ operation: 'backup', status: 'started', file_name: '', message: '', started_at: '', finished_at: '' });
function settingValue(form) {
  if (form.value_type === 'number') { const n = Number(form.setting_value); if (!Number.isFinite(n)) throw new Error('Enter a valid number for this setting.'); return n; }
  if (form.value_type === 'boolean') return form.setting_value === true || form.setting_value === 'true';
  if (form.value_type === 'json') { try { return JSON.parse(form.setting_value); } catch { throw new Error('Enter valid JSON for this setting value.'); } }
  return String(form.setting_value ?? '');
}
function settingText(v) { return typeof v === 'string' ? v : JSON.stringify(v, null, 2); }

export default function SystemAdminPage() {
  const { resource = 'settings' } = useParams();
  const key = resources[resource] ? resource : 'settings';
  const config = resources[key];
  const [rows, setRows] = useState([]), [total, setTotal] = useState(0), [page, setPage] = useState(1);
  const [search, setSearch] = useState(''), [valueType, setValueType] = useState(''), [operation, setOperation] = useState(''), [status, setStatus] = useState('');
  const [dateFrom, setDateFrom] = useState(''), [dateTo, setDateTo] = useState('');
  const [loading, setLoading] = useState(true), [saving, setSaving] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [modal, setModal] = useState(false), [selected, setSelected] = useState(null), [settingForm, setSettingForm] = useState(emptySetting()), [hookForm, setHookForm] = useState(emptyHook());
  const [detail, setDetail] = useState(null);
  const isSettings = key === 'settings', isFiles = key === 'backup-files', isHooks = key === 'backup-hooks';

  const load = useCallback(async (next = 1) => {
    setLoading(true); setError('');
    try {
      const q = new URLSearchParams();
      if (search.trim()) q.set('search', search.trim());
      if (isSettings) { q.set('page', String(next)); q.set('limit', String(LIMIT)); if (valueType) q.set('value_type', valueType); }
      if (isHooks) {
        q.set('page', String(next)); q.set('limit', String(LIMIT));
        if (operation) q.set('operation', operation); if (status) q.set('status', status);
        if (dateFrom) q.set('date_from', dateFrom); if (dateTo) q.set('date_to', dateTo);
      }
      const path = isSettings ? '/backoffice/system/settings' : isFiles ? '/backoffice/system/backup-files' : '/backoffice/system/backup-hooks';
      const result = await apiRequest(`${path}${q.size ? `?${q}` : ''}`);
      const list = unwrap(result); const safe = Array.isArray(list) ? list : [];
      setRows(safe); setTotal(totalOf(result, safe)); setPage(next);
    } catch (e) { setRows([]); setTotal(0); setError(e.message || `Unable to load ${config.title.toLowerCase()}.`); }
    finally { setLoading(false); }
  }, [key, search, valueType, operation, status, dateFrom, dateTo]);
  useEffect(() => { setDetail(null); setNotice(''); load(1); }, [load]);
  const pages = Math.max(1, Math.ceil(total / LIMIT));
  const openCreate = () => { setSelected(null); setSettingForm(emptySetting()); setHookForm(emptyHook()); setModal(true); setError(''); };
  const openEditSetting = async row => {
    setError(''); setNotice('');
    try {
      const r = await apiRequest(`/backoffice/system/settings/${encodeURIComponent(row.setting_key || row.key)}`);
      const item = r?.data?.setting || r?.setting || r?.data || r;
      setSelected(item); setSettingForm({ setting_key: item.setting_key || item.key || '', setting_value: settingText(item.setting_value ?? item.value), value_type: item.value_type || 'string', description: item.description || '' }); setModal(true);
    } catch (e) { setError(e.message || 'Unable to load setting details.'); }
  };
  const openEditHook = async row => {
    setError(''); setNotice('');
    try {
      const r = await apiRequest(`/backoffice/system/backup-hooks/${row.id}`); const item = r?.data?.hook || r?.hook || r?.data || r;
      setSelected(item); setHookForm({ operation: item.operation || 'backup', status: item.status || 'started', file_name: item.file_name || '', message: item.message || '', started_at: (item.started_at || '').slice(0, 16), finished_at: (item.finished_at || '').slice(0, 16) }); setModal(true);
    } catch (e) { setError(e.message || 'Unable to load backup status details.'); }
  };
  const submit = async e => {
    e.preventDefault(); setSaving(true); setError(''); setNotice('');
    try {
      if (isSettings) {
        const body = { setting_value: settingValue(settingForm), value_type: settingForm.value_type, description: settingForm.description };
        if (selected) await apiRequest(`/backoffice/system/settings/${encodeURIComponent(selected.setting_key || selected.key)}`, { method: 'PUT', body: JSON.stringify(body) });
        else await apiRequest('/backoffice/system/settings', { method: 'POST', body: JSON.stringify({ setting_key: settingForm.setting_key.trim(), ...body }) });
      } else {
        const body = { ...hookForm };
        Object.keys(body).forEach(k => { if (body[k] === '') delete body[k]; });
        if (selected) await apiRequest(`/backoffice/system/backup-hooks/${selected.id}`, { method: 'PUT', body: JSON.stringify(body) });
        else await apiRequest('/backoffice/system/backup-hooks', { method: 'POST', body: JSON.stringify(body) });
      }
      setModal(false); setNotice(selected ? 'Record updated successfully.' : 'Record created successfully.'); await load(1);
    } catch (e2) { setError(e2.message || 'The request could not be completed.'); }
    finally { setSaving(false); }
  };
  const openDetail = async row => {
    if (isFiles) { setDetail(row); return; }
    try {
      const path = isSettings ? `/backoffice/system/settings/${encodeURIComponent(row.setting_key || row.key)}` : `/backoffice/system/backup-hooks/${row.id}`;
      const r = await apiRequest(path); setDetail(r?.data?.setting || r?.data?.hook || r?.setting || r?.hook || r?.data || r);
    } catch (e) { setError(e.message || 'Unable to load record details.'); }
  };
  const columns = useMemo(() => isSettings ? ['setting_key', 'setting_value', 'value_type', 'description'] : isFiles ? ['file_name', 'size', 'created_at', 'modified_at'] : ['id', 'operation', 'status', 'file_name', 'message', 'started_at', 'finished_at'], [key]);
  const titleOf = row => row?.setting_key || row?.key || row?.file_name || `${human(row?.operation)} #${row?.id ?? ''}`;

  return <section className="geo-page">
    <div className="geo-heading"><div><div className="page-eyebrow">ADMINISTRATION / SYSTEM</div><h1>{config.title}</h1><p>{config.description}</p></div><div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{!isFiles && <button className="geo-primary" onClick={openCreate}><Plus size={15}/>{isSettings ? 'Create setting' : 'Record status'}</button>}<button className="geo-secondary" onClick={() => load(page)} disabled={loading}><RefreshCw size={15}/> Refresh</button></div></div>
    <div className="geo-tabs">{Object.entries(resources).map(([id, item]) => <NavLink key={id} to={`/system-admin/${id}`} className={({ isActive }) => isActive ? 'active' : ''}>{item.title}</NavLink>)}</div>
    <div className="geo-stats"><div><span>{isFiles ? 'SQL files listed' : 'Matching records'}</span><strong>{total.toLocaleString()}</strong></div><div><span>Current page</span><strong>{page} / {pages}</strong></div><div><span>Mode</span><strong className="geo-api">{isFiles ? 'Read only' : 'API managed'}</strong></div></div>
    {notice && <div className="geo-notice"><CheckCircle2 size={15}/>{notice}<button onClick={() => setNotice('')}>Dismiss</button></div>}
    {error && <div className="geo-error"><AlertCircle size={16}/>{error}<button onClick={() => load(page)}>Retry</button></div>}
    <div className="geo-toolbar"><div className="geo-search"><Search size={16}/><input value={search} placeholder={`Search ${config.title.toLowerCase()}…`} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && load(1)}/></div>
      {isSettings && <select value={valueType} onChange={e => setValueType(e.target.value)}><option value="">All value types</option>{['string','number','boolean','json'].map(x => <option key={x} value={x}>{human(x)}</option>)}</select>}
      {isHooks && <><select value={operation} onChange={e => setOperation(e.target.value)}><option value="">All operations</option><option value="backup">Backup</option><option value="restore">Restore</option></select><select value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option><option value="started">Started</option><option value="succeeded">Succeeded</option><option value="failed">Failed</option></select><label className="geo-filter-control">FROM<input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}/></label><label className="geo-filter-control">TO<input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}/></label></>}
      <CsvExportButton rows={rows} columns={columns} filename="ak360-system-admin.csv"/><button className="geo-icon-btn" title="Apply filters" onClick={() => load(1)}><Search size={15}/></button></div>
    {isHooks && <div className="account-security-note"><Database size={17}/><span>Important: the API stores backup/restore status metadata only. It does not trigger or perform database backup or restore jobs.</span></div>}
    <div className="geo-table-wrap"><table><thead><tr>{columns.map(c => <th key={c}>{human(c)}</th>)}<th>Actions</th></tr></thead><tbody>
      {loading ? <TableLoadingRows colSpan={columns.length + 1}/> : rows.length === 0 ? <tr><td colSpan={columns.length + 1} className="geo-empty">No records returned by the API.</td></tr> : rows.map((row, i) => <tr key={row.id ?? row.setting_key ?? row.key ?? row.file_name ?? i}>{columns.map(c => <td key={c}>{c === 'setting_value' ? <span className="system-value-cell">{display(row[c] ?? row.value)}</span> : display(row[c])}</td>)}<td><div className="geo-row-actions"><button className="geo-secondary" onClick={() => openDetail(row)}>View</button>{isSettings && <button className="geo-secondary" onClick={() => openEditSetting(row)}>Edit</button>}{isHooks && <button className="geo-secondary" onClick={() => openEditHook(row)}>Edit status</button>}</div></td></tr>)}
    </tbody></table></div>
    <div className="geo-pagination"><span>Showing {rows.length ? (page - 1) * LIMIT + 1 : 0}–{Math.min((page - 1) * LIMIT + rows.length, total)} of {total}</span><div><button disabled={page <= 1 || loading} onClick={() => load(page - 1)}>Previous</button><strong>{page} / {pages}</strong><button disabled={page >= pages || loading} onClick={() => load(page + 1)}>Next</button></div></div>

    {detail && <div className="geo-modal-backdrop" onClick={() => setDetail(null)}><div className="geo-modal" onClick={e => e.stopPropagation()}><div className="geo-modal-header"><div><span>RECORD DETAILS</span><h2>{titleOf(detail)}</h2></div><button className="geo-icon-btn" onClick={() => setDetail(null)}><X size={17}/></button></div><div className="geo-detail-grid">{Object.entries(detail).map(([k, v]) => <div key={k}><span>{human(k)}</span><strong>{display(v)}</strong></div>)}</div><div className="geo-modal-footer"><button className="geo-secondary" onClick={() => setDetail(null)}>Close</button></div></div></div>}
    {modal && <div className="geo-modal-backdrop" onClick={() => !saving && setModal(false)}><div className="geo-modal" onClick={e => e.stopPropagation()}><div className="geo-modal-header"><div><span>{selected ? 'UPDATE RECORD' : 'NEW RECORD'}</span><h2>{isSettings ? (selected ? 'Edit system setting' : 'Create system setting') : (selected ? 'Update status record' : 'Record backup / restore status')}</h2></div><button className="geo-icon-btn" onClick={() => setModal(false)} disabled={saving}><X size={17}/></button></div>
      <form onSubmit={submit}>
        {isSettings ? <div className="geo-form-grid">
          {!selected && <label className="geo-field"><span>Setting key *</span><input required maxLength={100} value={settingForm.setting_key} onChange={e => setSettingForm(v => ({ ...v, setting_key: e.target.value }))} placeholder="e.g. backup.retain_days"/></label>}
          <label className="geo-field"><span>Value type *</span><select value={settingForm.value_type} onChange={e => setSettingForm(v => ({ ...v, value_type: e.target.value, setting_value: v.value_type === e.target.value ? v.setting_value : e.target.value === 'boolean' ? 'false' : '' }))}>{['string','number','boolean','json'].map(x => <option key={x} value={x}>{human(x)}</option>)}</select></label>
          <label className="geo-field geo-span"><span>Setting value *</span>{settingForm.value_type === 'boolean' ? <select required value={String(settingForm.setting_value)} onChange={e => setSettingForm(v => ({ ...v, setting_value: e.target.value }))}><option value="true">True</option><option value="false">False</option></select> : settingForm.value_type === 'json' ? <textarea required rows={5} value={settingForm.setting_value} onChange={e => setSettingForm(v => ({ ...v, setting_value: e.target.value }))} placeholder={'{\n  "enabled": true\n}'}/> : <input required type={settingForm.value_type === 'number' ? 'number' : 'text'} value={settingForm.setting_value} onChange={e => setSettingForm(v => ({ ...v, setting_value: e.target.value }))}/>}</label>
          <label className="geo-field geo-span"><span>Description</span><input maxLength={255} value={settingForm.description} onChange={e => setSettingForm(v => ({ ...v, description: e.target.value }))}/></label>
        </div> : <div className="geo-form-grid">
          <label className="geo-field"><span>Operation *</span><select required value={hookForm.operation} onChange={e => setHookForm(v => ({ ...v, operation: e.target.value }))}><option value="backup">Backup</option><option value="restore">Restore</option></select></label>
          <label className="geo-field"><span>Status</span><select value={hookForm.status} onChange={e => setHookForm(v => ({ ...v, status: e.target.value }))}><option value="started">Started</option><option value="succeeded">Succeeded</option><option value="failed">Failed</option></select></label>
          <label className="geo-field geo-span"><span>File name</span><input maxLength={255} value={hookForm.file_name} onChange={e => setHookForm(v => ({ ...v, file_name: e.target.value }))} placeholder="SQL file name, if applicable"/></label>
          <label className="geo-field geo-span"><span>Message</span><textarea rows={3} value={hookForm.message} onChange={e => setHookForm(v => ({ ...v, message: e.target.value }))}/></label>
          <label className="geo-field"><span>Started at</span><input type="datetime-local" value={hookForm.started_at} onChange={e => setHookForm(v => ({ ...v, started_at: e.target.value }))}/></label>
          <label className="geo-field"><span>Finished at</span><input type="datetime-local" value={hookForm.finished_at} onChange={e => setHookForm(v => ({ ...v, finished_at: e.target.value }))}/></label>
        </div>}
        <div className="geo-modal-footer"><button type="button" className="geo-secondary" onClick={() => setModal(false)} disabled={saving}>Cancel</button><button className="geo-primary" disabled={saving}>{saving ? 'Saving…' : selected ? 'Save changes' : 'Create record'}</button></div>
      </form>
    </div></div>}
  </section>;
}
