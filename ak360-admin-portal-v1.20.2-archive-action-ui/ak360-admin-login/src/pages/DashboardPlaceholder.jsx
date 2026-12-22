import React from 'react';
import { useAuth } from '../auth/AuthContext';
import { Activity, LogOut, ShieldCheck } from 'lucide-react';

export default function DashboardPlaceholder() {
  const { session, signOut } = useAuth();
  const user = session?.user || session?.data?.user || session?.profile || {};
  const roles = session?.roles || user?.roles || [];
  return <main className="welcome-screen"><header className="welcome-header"><div className="brand-mark"><Activity size={22}/></div><strong>AK360 <small>ADMIN</small></strong><button onClick={signOut}><LogOut size={16}/> Sign out</button></header><section className="welcome-card"><div className="welcome-icon"><ShieldCheck size={28}/></div><p className="form-kicker">AUTHENTICATED SESSION</p><h1>Welcome to AK360</h1><p>You have successfully signed in. The admin module workspace can be connected next.</p><div className="session-meta"><span>Signed in as</span><strong>{user.full_name_en || user.username || 'Authenticated user'}</strong>{roles.length > 0 && <><span>Role</span><strong>{roles.map(r => typeof r === 'string' ? r : r.name || r.code).join(', ')}</strong></>}</div></section></main>;
}
