import React from 'react';
import { useState } from 'react';
import { Activity, ArrowLeft, ArrowRight, Eye, EyeOff, Fingerprint, LockKeyhole, ShieldCheck, UserRound } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

export default function LoginPage() {
  const { signIn } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [mfaToken, setMfaToken] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function handleSubmit(event) {
    event.preventDefault(); setError(''); setNotice(''); setLoading(true);
    try {
      const credentials = mfaToken
        ? { username, password, mfa_token: mfaToken, mfa_code: mfaCode.trim() }
        : { username: username.trim(), password };
      const result = await signIn(credentials);
      if (result.requiresMfa) {
        setMfaToken(result.mfaToken);
        setNotice('Multi-factor authentication is enabled. Enter the current code from your authenticator app.');
      }
    } catch (e) { setError(e.message || 'Sign in failed. Please try again.'); }
    finally { setLoading(false); }
  }

  function backToCredentials() { setMfaToken(null); setMfaCode(''); setError(''); setNotice(''); }

  return (
    <main className="login-shell">
      <section className="brand-panel">
        <div className="brand-top"><img className="login-brand-logo" src={`${import.meta.env.BASE_URL}we-the-leaders-logo.webp`} alt="We The Leaders — Lead the Change"/></div>
        <div className="brand-copy">
          <div className="eyebrow"><span className="eyebrow-dot"/> BACK OFFICE PORTAL</div>
          <h1>One platform.<br/><em>Every connection.</em></h1>
          <p>A secure workspace to manage your organisation, people, geography and community operations.</p>
        </div>
        <div className="network-art" aria-hidden="true">
          <div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="orbit orbit-three"/>
          <div className="orbit-core"><Activity size={38}/></div>
          <span className="node node-a"/><span className="node node-b"/><span className="node node-c"/><span className="node node-d"/>
          <span className="art-line line-a"/><span className="art-line line-b"/><span className="art-line line-c"/>
        </div>
        <div className="brand-footer"><span><ShieldCheck size={15}/> Secure access</span><span>AK360 · Management suite</span></div>
      </section>

      <section className="form-panel">
        <div className="form-wrap">
          <div className="mobile-brand"><img src={`${import.meta.env.BASE_URL}we-the-leaders-logo.webp`} alt="We The Leaders"/></div>
          <div className="form-heading">
            <div className="form-kicker">WELCOME BACK</div>
            <h2>{mfaToken ? 'Verify your identity' : 'Sign in to AK360'}</h2>
            <p>{mfaToken ? 'Enter the 6-digit authentication code to continue.' : 'Enter your credentials to access your workspace.'}</p>
          </div>

          <form onSubmit={handleSubmit} className="login-form">
            {!mfaToken ? <>
              <label htmlFor="username">Username</label>
              <div className="field-wrap"><UserRound size={18}/><input id="username" autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} placeholder="Enter your username" required autoFocus/></div>
              <div className="label-row"><label htmlFor="password">Password</label></div>
              <div className="field-wrap"><LockKeyhole size={18}/><input id="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" required/><button className="icon-button" type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(v => !v)}>{showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div>
              <div className="options-row"><label className="remember"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)}/> <span>Remember username</span></label><span className="secure-note"><ShieldCheck size={14}/> Secure login</span></div>
            </> : <>
              <label htmlFor="mfa">Authentication code</label>
              <div className="field-wrap mfa-field"><Fingerprint size={19}/><input id="mfa" inputMode="numeric" autoComplete="one-time-code" maxLength={8} value={mfaCode} onChange={e => setMfaCode(e.target.value.replace(/\D/g, ''))} placeholder="000 000" required autoFocus/></div>
              <button type="button" className="back-link" onClick={backToCredentials}><ArrowLeft size={15}/> Back to username and password</button>
            </>}

            {notice && <div className="notice-message"><ShieldCheck size={16}/><span>{notice}</span></div>}
            {error && <div className="error-message" role="alert">{error}</div>}
            <button className="submit-button" type="submit" disabled={loading || (mfaToken && mfaCode.length < 6)}>{loading ? <span className="spinner"/> : <>{mfaToken ? 'Verify and continue' : 'Sign in'} <ArrowRight size={18}/></>}</button>
          </form>
          <div className="form-bottom"><div className="security-note"><span className="security-icon"><LockKeyhole size={15}/></span><span><strong>Protected workspace</strong><small>Your session is authenticated and access-controlled.</small></span></div><p>Need access? Contact your system administrator.</p></div>
        </div>
        <div className="copyright">© {new Date().getFullYear()} AK360. All rights reserved. <span>•</span> Administration Portal</div>
      </section>
    </main>
  );
}
