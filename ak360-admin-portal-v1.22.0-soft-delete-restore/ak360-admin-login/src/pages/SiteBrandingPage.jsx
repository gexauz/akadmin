import React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, ImagePlus, RefreshCw, Save, UploadCloud } from 'lucide-react';
import { apiRequest } from '../api/client';

const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

function unwrap(payload) {
  return payload?.data?.branding || payload?.branding || payload?.data || payload || {};
}

export default function SiteBrandingPage() {
  const [branding, setBranding] = useState({ site_name: '', logo_url: '' });
  const [siteName, setSiteName] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingName, setSavingName] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const fileRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const response = await apiRequest('/backoffice/site-branding');
      const data = unwrap(response);
      const next = { site_name: data.site_name || '', logo_url: data.logo_url || '' };
      setBranding(next); setSiteName(next.site_name);
    } catch (e) {
      setError(e.message || 'Unable to load site branding.');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const chooseFile = event => {
    const selected = event.target.files?.[0] || null;
    setError(''); setNotice('');
    if (!selected) { setFile(null); setPreview(''); return; }
    if (!ALLOWED_TYPES.includes(selected.type)) {
      setFile(null); setPreview(''); event.target.value = '';
      setError('Choose a PNG, JPEG, or WebP image.'); return;
    }
    if (selected.size > MAX_LOGO_BYTES) {
      setFile(null); setPreview(''); event.target.value = '';
      setError('The logo file must be 2 MB or smaller.'); return;
    }
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  };

  const saveName = async event => {
    event.preventDefault(); setError(''); setNotice('');
    const value = siteName.trim();
    if (!value) { setError('Site name is required.'); return; }
    if (value.length > 150) { setError('Site name must be 150 characters or fewer.'); return; }
    setSavingName(true);
    try {
      await apiRequest('/backoffice/site-branding/', { method: 'PUT', body: JSON.stringify({ site_name: value }) });
      setBranding(current => ({ ...current, site_name: value }));
      setSiteName(value); setNotice('Site name updated successfully.');
    } catch (e) { setError(e.message || 'Unable to update site name.'); }
    finally { setSavingName(false); }
  };

  const uploadLogo = async event => {
    event.preventDefault(); setError(''); setNotice('');
    if (!file) { setError('Select a logo image before uploading.'); return; }
    const form = new FormData(); form.append('logo', file);
    setUploading(true);
    try {
      const response = await apiRequest('/backoffice/site-branding/logo', { method: 'POST', body: form });
      const data = unwrap(response);
      const returnedUrl = data.logo_url || data.url || data.logo?.url || '';
      setBranding(current => ({ ...current, logo_url: returnedUrl || current.logo_url }));
      setFile(null); setPreview('');
      if (fileRef.current) fileRef.current.value = '';
      setNotice('Logo uploaded successfully.');
      if (!returnedUrl) await load();
    } catch (e) { setError(e.message || 'Unable to upload the logo.'); }
    finally { setUploading(false); }
  };

  const currentLogo = preview || branding.logo_url;

  return <section className="geo-page branding-page">
    <div className="geo-heading">
      <div><span className="geo-eyebrow">SYSTEM CONFIGURATION</span><h1>Site Branding</h1><p>Manage the public site name and brand logo using the authenticated branding API.</p></div>
      <button className="geo-secondary" onClick={load} disabled={loading}><RefreshCw size={14}/> Refresh</button>
    </div>

    {notice && <div className="geo-notice"><CheckCircle2 size={16}/>{notice}<button onClick={() => setNotice('')} aria-label="Dismiss">×</button></div>}
    {error && <div className="geo-error"><AlertCircle size={16}/>{error}<button onClick={() => setError('')}>Dismiss</button></div>}

    {loading ? <div className="branding-loading"><span className="spinner dark"/>Loading site branding…</div> : <div className="branding-grid">
      <article className="branding-panel">
        <div className="branding-panel-head"><div><span>IDENTITY</span><h2>Site name</h2></div><div className="branding-panel-icon"><Save size={18}/></div></div>
        <p className="branding-help">This name is returned by the site-branding service and is editable by the system owner.</p>
        <form onSubmit={saveName}>
          <label className="geo-field"><span>Site name *</span><input value={siteName} onChange={e => setSiteName(e.target.value)} maxLength={150} required placeholder="Enter site name"/></label>
          <div className="branding-field-meta"><span>Maximum 150 characters</span><span>{siteName.length}/150</span></div>
          <div className="branding-actions"><button className="geo-primary" disabled={savingName || siteName.trim() === branding.site_name}>{savingName ? 'Saving…' : <><Save size={14}/> Save site name</>}</button></div>
        </form>
      </article>

      <article className="branding-panel">
        <div className="branding-panel-head"><div><span>VISUAL IDENTITY</span><h2>Site logo</h2></div><div className="branding-panel-icon"><ImagePlus size={18}/></div></div>
        <p className="branding-help">Upload the logo used by the site. The API accepts PNG, JPEG, or WebP images up to 2 MB.</p>
        <div className="branding-logo-preview">
          {currentLogo ? <img src={currentLogo} alt="Site logo preview"/> : <div className="branding-logo-empty"><ImagePlus size={28}/><span>No logo URL returned</span></div>}
        </div>
        <form onSubmit={uploadLogo}>
          <label className="branding-file-picker">
            <UploadCloud size={18}/><span>{file ? file.name : 'Choose logo image'}</span><input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={chooseFile}/>
          </label>
          <div className="branding-field-meta"><span>PNG, JPEG or WebP</span><span>Maximum 2 MB</span></div>
          {file && <div className="branding-selected-file">Selected: {file.name} · {(file.size / 1024).toFixed(0)} KB</div>}
          <div className="branding-actions"><button className="geo-primary" disabled={uploading || !file}>{uploading ? 'Uploading…' : <><UploadCloud size={14}/> Upload logo</>}</button></div>
        </form>
      </article>
    </div>}
    <div className="branding-api-note"><AlertCircle size={15}/><span>Only the system owner can update branding. Access is enforced by the API; the frontend does not bypass server authorization.</span></div>
  </section>;
}
