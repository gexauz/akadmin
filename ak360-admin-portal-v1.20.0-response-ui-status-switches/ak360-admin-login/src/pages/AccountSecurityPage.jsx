import React from 'react';
import { useCallback, useEffect, useState } from 'react';
import { NavLink, useParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, LockKeyhole, RefreshCw, ShieldCheck, UserRound, Smartphone } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../auth/AuthContext';

const unwrap = r => r?.data?.profile || r?.profile || r?.data?.user || r?.user || r?.data || r || {};
const pretty = v => v == null || v === '' ? '—' : typeof v === 'object' ? JSON.stringify(v, null, 2) : String(v);
const routes = {
  profile: { title: 'Profile', description: 'View and update the signed-in administrator profile.', icon: UserRound },
  password: { title: 'Password', description: 'Change your password. Other active sessions are revoked by the API after a successful change.', icon: LockKeyhole },
  mfa: { title: 'Multi-factor authentication', description: 'Set up time-based one-time password (TOTP) authentication for this account.', icon: ShieldCheck },
  sessions: { title: 'Sessions', description: 'Review the current authenticated session and revoke it when signing out.', icon: Smartphone }
};

export default function AccountSecurityPage() {
  const { resource = 'profile' } = useParams();
  const key = routes[resource] ? resource : 'profile';
  const config = routes[key];
  const { session, refreshSession, signOut } = useAuth();
  const [profile, setProfile] = useState({ full_name_en: '', full_name_ta: '', email: '', mobile: '' });
  const [password, setPassword] = useState({ current_password: '', new_password: '' });
  const [mfaCode, setMfaCode] = useState('');
  const [disableForm, setDisableForm] = useState({ password: '', mfa_code: '' });
  const [setup, setSetup] = useState(null);
  const [loading, setLoading] = useState(key === 'profile' || key === 'sessions');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [sessionData, setSessionData] = useState(session || null);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      if (key === 'profile') {
        const result = await apiRequest('/backoffice/auth/profile');
        const p = unwrap(result);
        setProfile({ full_name_en: p.full_name_en || '', full_name_ta: p.full_name_ta || '', email: p.email || '', mobile: p.mobile || '' });
      } else if (key === 'sessions') {
        const result = await apiRequest('/backoffice/auth/session');
        setSessionData(unwrap(result));
      }
    } catch (e) { setError(e.message || `Unable to load ${config.title.toLowerCase()}.`); }
    finally { setLoading(false); }
  }, [key]);

  useEffect(() => { if (key === 'profile' || key === 'sessions') load(); else { setError(''); setNotice(''); } }, [key, load]);

  const submit = async e => {
    e.preventDefault(); setSaving(true); setError(''); setNotice('');
    try {
      if (key === 'profile') {
        await apiRequest('/backoffice/auth/profile', { method: 'PUT', body: JSON.stringify(profile) });
        await refreshSession().catch(() => {});
        setNotice('Profile updated successfully.');
      } else if (key === 'password') {
        await apiRequest('/backoffice/auth/password', { method: 'POST', body: JSON.stringify(password) });
        setPassword({ current_password: '', new_password: '' });
        setNotice('Password updated. Other active sessions have been revoked.');
      } else if (key === 'mfa' && setup) {
        await apiRequest('/backoffice/auth/mfa/enable', { method: 'POST', body: JSON.stringify({ mfa_code: mfaCode }) });
        setSetup(null); setMfaCode(''); await refreshSession().catch(() => {});
        setNotice('Multi-factor authentication enabled.');
      }
    } catch (e2) { setError(e2.message || 'The request could not be completed.'); }
    finally { setSaving(false); }
  };

  const startSetup = async () => {
    setSaving(true); setError(''); setNotice('');
    try { const result = await apiRequest('/backoffice/auth/mfa/setup', { method: 'POST' }); setSetup(unwrap(result)); }
    catch (e) { setError(e.message || 'Unable to start MFA setup.'); }
    finally { setSaving(false); }
  };
  const disableMfa = async e => {
    e.preventDefault(); setSaving(true); setError(''); setNotice('');
    try { await apiRequest('/backoffice/auth/mfa/disable', { method: 'POST', body: JSON.stringify(disableForm) }); setDisableForm({ password: '', mfa_code: '' }); await refreshSession().catch(() => {}); setNotice('Multi-factor authentication disabled.'); }
    catch (e2) { setError(e2.message || 'Unable to disable MFA.'); }
    finally { setSaving(false); }
  };

  const user = sessionData?.user || sessionData?.data?.user || session?.user || {};
  const roles = sessionData?.roles || user?.roles || session?.roles || [];
  const permissions = sessionData?.permissions || user?.permissions || session?.permissions || [];
  const scopes = sessionData?.scopes || user?.scopes || session?.scopes || [];
  const mfaEnabled = Boolean(sessionData?.mfa_enabled ?? user?.mfa_enabled ?? session?.mfa_enabled ?? user?.two_factor_enabled);
  const sessionExpiry = sessionData?.expires_at || sessionData?.expiry || sessionData?.expiresAt || sessionData?.session?.expires_at;

  return <section className="geo-page">
    <div className="geo-heading"><div><div className="page-eyebrow">ACCOUNT / SECURITY</div><h1>{config.title}</h1><p>{config.description}</p></div><button className="geo-secondary" onClick={load} disabled={loading}><RefreshCw size={15}/> Refresh</button></div>
    <div className="geo-tabs">{Object.entries(routes).map(([id, item]) => <NavLink key={id} to={`/account/${id}`} className={({isActive}) => isActive ? 'active' : ''}>{item.title}</NavLink>)}</div>
    {notice && <div className="geo-notice"><CheckCircle2 size={15}/>{notice}</div>}
    {error && <div className="geo-error"><AlertCircle size={16}/>{error}<button onClick={load}>Retry</button></div>}
    {loading ? <div className="dashboard-loading"><span className="spinner dark"/> Loading account information…</div> : <>
      {key === 'profile' && <form className="geo-form-card account-form" onSubmit={submit}><div className="geo-form-grid">
        <label className="geo-field"><span>Full name (English)</span><input value={profile.full_name_en} onChange={e=>setProfile(v=>({...v,full_name_en:e.target.value}))}/></label>
        <label className="geo-field"><span>Full name (Tamil)</span><input value={profile.full_name_ta} onChange={e=>setProfile(v=>({...v,full_name_ta:e.target.value}))}/></label>
        <label className="geo-field"><span>Email</span><input type="email" value={profile.email} onChange={e=>setProfile(v=>({...v,email:e.target.value}))}/></label>
        <label className="geo-field"><span>Mobile</span><input value={profile.mobile} onChange={e=>setProfile(v=>({...v,mobile:e.target.value}))}/></label>
      </div><div className="geo-modal-footer"><button className="geo-primary" disabled={saving}>{saving?'Saving…':'Save profile'}</button></div></form>}
      {key === 'password' && <form className="geo-form-card account-form" onSubmit={submit}><div className="account-security-note"><LockKeyhole size={18}/><span>Choose a strong password that you do not use on other services.</span></div><div className="geo-form-grid">
        <label className="geo-field"><span>Current password *</span><input type="password" required autoComplete="current-password" value={password.current_password} onChange={e=>setPassword(v=>({...v,current_password:e.target.value}))}/></label>
        <label className="geo-field"><span>New password *</span><input type="password" required autoComplete="new-password" value={password.new_password} onChange={e=>setPassword(v=>({...v,new_password:e.target.value}))}/></label>
      </div><div className="geo-modal-footer"><button className="geo-primary" disabled={saving}>{saving?'Updating…':'Change password'}</button></div></form>}
      {key === 'mfa' && <div className="account-stack"><div className="account-status-card"><div className="account-status-icon"><ShieldCheck size={22}/></div><div><strong>Multi-factor authentication</strong><p>{mfaEnabled?'MFA status is enabled for this account.':'MFA status is not reported as enabled in the current session response.'}</p></div><span className={`account-status-pill ${mfaEnabled?'is-on':''}`}>{mfaEnabled?'Enabled':'Not confirmed'}</span></div>
        {!setup ? <div className="account-panel"><h2>Authenticator app setup</h2><p>Start setup to receive the TOTP secret and otpauth URL. MFA remains off until you confirm a valid code.</p><button className="geo-primary" onClick={startSetup} disabled={saving}>Start MFA setup</button></div> : <div className="account-panel"><h2>Confirm authenticator setup</h2><p>Add this account to an authenticator app using the returned secret or otpauth URL, then enter the current six-digit code.</p><div className="account-secret"><span>TOTP secret</span><code>{setup.secret || setup.totp_secret || 'Secret not present in response'}</code></div><div className="account-secret"><span>Authenticator URL</span><code>{setup.otpauth_url || setup.otpauthUrl || 'URL not present in response'}</code></div><form onSubmit={submit}><label className="geo-field"><span>Authentication code *</span><input required inputMode="numeric" autoComplete="one-time-code" value={mfaCode} onChange={e=>setMfaCode(e.target.value)} placeholder="Enter code from authenticator"/></label><div className="geo-modal-footer"><button type="button" className="geo-secondary" onClick={()=>setSetup(null)}>Cancel setup</button><button className="geo-primary" disabled={saving}>{saving?'Verifying…':'Enable MFA'}</button></div></form></div>}
        <form className="account-panel" onSubmit={disableMfa}><h2>Disable MFA</h2><p>Requires the account password and a current authenticator code.</p><div className="geo-form-grid"><label className="geo-field"><span>Password *</span><input type="password" required autoComplete="current-password" value={disableForm.password} onChange={e=>setDisableForm(v=>({...v,password:e.target.value}))}/></label><label className="geo-field"><span>MFA code *</span><input required inputMode="numeric" value={disableForm.mfa_code} onChange={e=>setDisableForm(v=>({...v,mfa_code:e.target.value}))}/></label></div><div className="geo-modal-footer"><button className="geo-secondary" disabled={saving}>Disable MFA</button></div></form>
      </div>}
      {key === 'sessions' && <div className="account-stack"><div className="account-panel"><div className="account-panel-heading"><h2>Current session</h2><span className="account-status-pill is-on">Authenticated</span></div><div className="geo-detail-grid">{[['User',user.full_name_en || user.username],['Username',user.username],['Email',user.email],['Session expiry',sessionExpiry],['Roles',roles.map(x=>typeof x==='string'?x:x.name_en||x.name||x.code).join(', ')],['Permissions',permissions.length],['Access scopes',scopes.length]].map(([label,val])=><div key={label}><span>{label}</span><strong>{pretty(val)}</strong></div>)}</div><p className="account-muted">This page displays the current bearer-token session only. The API does not document a list of all active sessions.</p><button className="geo-secondary account-logout" onClick={signOut}>Sign out and revoke this session</button></div></div>}
    </>}
  </section>;
}
