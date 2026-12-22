import React, { Suspense, lazy } from 'react';
import { Navigate, NavLink, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { useMemo, useState } from 'react';
import {
  Activity, LayoutDashboard, Map, MapPin, Users, UserRoundCheck, Building2,
  CircleAlert, Upload, FileBarChart, ClipboardList, Shield, Settings, UserCog,
  ChevronDown, ChevronRight, Menu, X, Search, Bell, LogOut, UserCircle, PanelLeftClose
} from 'lucide-react';
import { useAuth } from './auth/AuthContext';
const LoginPage = lazy(() => import('./pages/LoginPage'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const ModulePlaceholder = lazy(() => import('./pages/ModulePlaceholder'));
const GeographyPage = lazy(() => import('./pages/GeographyPage'));
const RepresentativesPage = lazy(() => import('./pages/RepresentativesPage'));
const MembersPage = lazy(() => import('./pages/MembersPage'));
const VolunteersPage = lazy(() => import('./pages/VolunteersPage'));
const IssuesPage = lazy(() => import('./pages/IssuesPage'));
const OrganisationPage = lazy(() => import('./pages/OrganisationPage'));
const ImportsPage = lazy(() => import('./pages/ImportsPage'));
const ReportsPage = lazy(() => import('./pages/ReportsPage'));
const AuditPage = lazy(() => import('./pages/AuditPage'));
const AccessControlPage = lazy(() => import('./pages/AccessControlPage'));
const AccountSecurityPage = lazy(() => import('./pages/AccountSecurityPage'));
const SystemAdminPage = lazy(() => import('./pages/SystemAdminPage'));
const SiteBrandingPage = lazy(() => import('./pages/SiteBrandingPage'));
const PostOfficesPage = lazy(() => import('./pages/PostOfficesPage'));
const IssueAttachmentsPage = lazy(() => import('./pages/IssueAttachmentsPage'));
const TrashPage = lazy(() => import('./pages/TrashPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const ResponseCodesPage = lazy(() => import('./pages/ResponseCodesPage'));

const navigation = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { label: 'Geography', icon: Map, children: [
    ['States','/geography/states'], ['Districts','/geography/districts'], ['Revenue Units','/geography/revenue-units'],
    ['Villages','/geography/villages'], ['Habitations','/geography/habitations'], ['Local Bodies','/geography/local-bodies'],
    ['Wards','/geography/wards'], ['Polling Stations','/geography/polling-stations'], ['Parliamentary Constituencies','/geography/parliamentary-constituencies'],
    ['Assembly Constituencies','/geography/assembly-constituencies'], ['Post Offices & PIN Hierarchy','/post-offices'], ['Geographical Mappings','/geography/geographical-mappings'], ['Geo Links','/geography/geo-links']
  ]},
  { label: 'Representatives & Offices', icon: UserRoundCheck, children: [
    ['Office Types','/representatives/office-types'], ['Offices','/representatives/offices'],
    ['Representatives','/representatives'], ['Appointments','/representatives/appointments'], ['Vacancies','/representatives/vacancies']
  ]},
  { label: 'Members', icon: Users, children: [
    ['Members Directory','/members'], ['Member Contacts','/members/member-contacts'], ['Member Consents','/members/member-consents'],
    ['Member Skills','/members/member-skills'], ['Duplicate Reviews','/members/duplicates']
  ]},
  { label: 'Volunteers', icon: UserCircle, children: [
    ['Volunteers Directory','/volunteers'], ['Availability','/volunteers/volunteer-availability'],
    ['Volunteer Skills','/volunteers/volunteer-skills'], ['Service History','/volunteers/service-history']
  ]},
  { label: 'Local Issues', icon: CircleAlert, children: [
    ['Issue Categories','/local-issues/categories'], ['Issues','/local-issues'], ['Assignments','/local-issues/assignments'], ['Follow-ups','/local-issues/follow-ups'], ['Attachments','/local-issues/attachments']
  ]},
  { label: 'Organisation', icon: Building2, children: [
    ['Unit Types','/organisation/unit-types'], ['Units','/organisation/units'], ['Role Types','/organisation/role-types'], ['Appointments','/organisation/appointments']
  ]},
  { label: 'Imports', path: '/imports', icon: Upload },
  { label: 'Reports', path: '/reports', icon: FileBarChart },
  { label: 'Audit', icon: ClipboardList, children: [
    ['Audit Logs','/audit'], ['Record Changes','/audit/record-changes'], ['Export Logs','/audit/export-logs']
  ]},
  { label: 'Access Control', icon: Shield, children: [
    ['Users','/access-control/users'], ['Roles','/access-control/roles'], ['Permissions','/access-control/permissions'], ['Role Permissions','/access-control/role-permissions'], ['User Roles','/access-control/user-roles'], ['User Access Scopes','/access-control/user-access-scopes']
  ]},
  { label: 'System Admin', icon: Settings, children: [
    ['System Settings','/system-admin/settings'], ['Backup Files','/system-admin/backup-files'], ['Backup & Restore Status','/system-admin/backup-hooks'], ['HTTP Response Codes','/system-admin/response-codes'], ['Trash','/system-admin/trash']
  ] },
  { label: 'Account & Security', icon: UserCog, children: [
    ['Profile','/account/profile'], ['Password','/account/password'], ['MFA','/account/mfa'], ['Sessions','/account/sessions']
  ]},
  { label: 'Site Branding', path: '/site-branding', icon: Activity }
];

function getPermissionSet(session) {
  const source = session?.permissions || session?.data?.permissions || session?.user?.permissions || [];
  const list = Array.isArray(source) ? source : Object.entries(source).filter(([, allowed]) => Boolean(allowed)).map(([code]) => code);
  return new Set(list.map(p => typeof p === 'string' ? p : p?.code || (p?.module && p?.action ? `${p.module}.${p.action}` : '')).filter(Boolean));
}
function hasAccess(item, permissionSet) {
  if (!item.permission || permissionSet.size === 0) return true;
  return permissionSet.has(item.permission) || permissionSet.has('*');
}

function ProtectedRoute({ children }) {
  const { session, checking } = useAuth();
  if (checking) return <div className="app-loading"><span className="spinner dark"/><p>Checking secure session…</p></div>;
  return session ? children : <Navigate to="/login" replace/>;
}

function Sidebar({ open, onClose, collapsed, setCollapsed }) {
  const location = useLocation();
  const { session } = useAuth();
  const permissions = useMemo(() => getPermissionSet(session), [session]);
  const [expanded, setExpanded] = useState(() => Object.fromEntries(navigation.filter(x => x.children).map(x => [x.label, x.children.some(c => location.pathname === c[1] || location.pathname.startsWith(c[1] + '/'))])));
  React.useEffect(() => { setExpanded(current => { const next = { ...current }; navigation.filter(x => x.children).forEach(group => { if (group.children.some(([, path]) => location.pathname === path || location.pathname.startsWith(path + '/'))) next[group.label] = true; }); return next; }); }, [location.pathname]);
  const visible = navigation.filter(item => hasAccess(item, permissions));
  return <>
    {open && <button className="sidebar-scrim" onClick={onClose} aria-label="Close navigation"/>}
    <aside className={`admin-sidebar ${open ? 'sidebar-open' : ''} ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <div className="sidebar-brand"><div className="sidebar-logo-wrap">{!collapsed && <img src={`${import.meta.env.BASE_URL}we-the-leaders-logo.webp`} alt="We The Leaders — Lead the Change"/>}{collapsed && <span className="sidebar-logo-dot">W</span>}</div><button className="sidebar-close" onClick={onClose}><X size={18}/></button></div>
      <div className="sidebar-caption">WORKSPACE</div>
      <nav className="side-nav">
        {visible.map(item => {
          const Icon = item.icon;
          if (item.children) return <div className="nav-group" key={item.label}>
            <button className={`nav-group-button ${item.children.some(c => location.pathname === c[1]) ? 'nav-active-parent' : ''}`} title={collapsed ? item.label : undefined} onClick={() => collapsed ? setCollapsed(false) : setExpanded(v => ({...v,[item.label]:!v[item.label]}))}>
              <Icon size={18}/>{!collapsed && <><span>{item.label}</span>{expanded[item.label] ? <ChevronDown size={15}/> : <ChevronRight size={15}/>}</>}
            </button>
            {!collapsed && expanded[item.label] && <div className="nav-children">{item.children.map(([label,path]) => <NavLink key={path} to={path} onClick={onClose} className={({isActive}) => `nav-child ${isActive ? 'nav-child-active' : ''}`}>{label}</NavLink>)}</div>}
          </div>;
          return <NavLink key={item.path} to={item.path} end={item.path === '/'} title={collapsed ? item.label : undefined} onClick={onClose} className={({isActive}) => `nav-link ${isActive ? 'nav-link-active' : ''}`}><Icon size={18}/>{!collapsed && <span>{item.label}</span>}</NavLink>;
        })}
      </nav>
      <div className="sidebar-bottom">{!collapsed && <><span className="online-dot"/> API-connected workspace</>}<button title="Collapse sidebar" onClick={() => setCollapsed(v => !v)}><PanelLeftClose size={17}/></button></div>
    </aside>
  </>;
}

function AdminLayout() {
  const { session, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const user = session?.user || session?.data?.user || session?.profile || {};
  const location = useLocation();
  const pageTitle = location.pathname === '/' ? 'Dashboard' : location.pathname.split('/').filter(Boolean).slice(-1)[0].replaceAll('-', ' ').replace(/\b\w/g, c => c.toUpperCase());
  return <div className="admin-app">
    <Sidebar open={mobileOpen} onClose={() => setMobileOpen(false)} collapsed={collapsed} setCollapsed={setCollapsed}/>
    <div className={`admin-main ${collapsed ? 'main-expanded' : ''}`}>
      <header className="admin-topbar">
        <button className="mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={20}/></button>
        <div className="topbar-title"><span>AK360 /</span> {pageTitle}</div>
        <div className="topbar-actions"><button className="top-icon" aria-label="Search"><Search size={18}/></button><button className="top-icon" aria-label="Notifications"><Bell size={18}/></button><div className="topbar-user"><div className="user-avatar">{(user.full_name_en || user.username || 'A').slice(0,1).toUpperCase()}</div><div className="user-summary"><strong>{user.full_name_en || user.username || 'Administrator'}</strong><small>{(session?.roles || user.roles || []).map(r => typeof r === 'string' ? r : r.name || r.code).join(', ') || 'Signed-in user'}</small></div><button className="top-icon logout-icon" onClick={signOut} title="Sign out"><LogOut size={17}/></button></div></div>
      </header>
      <main className="admin-content"><Outlet/></main>
      <footer className="admin-footer">AK360 Administration Portal <span>•</span> Secure back-office workspace</footer>
    </div>
  </div>;
}

function RouteLoading() {
  return <div className="route-loading" role="status" aria-live="polite"><span className="spinner dark"/><span>Loading screen…</span></div>;
}

export default function App() {
  const { session } = useAuth();
  return <Suspense fallback={<RouteLoading/>}><Routes>
    <Route path="/login" element={session ? <Navigate to="/" replace/> : <LoginPage/>}/>
    <Route element={<ProtectedRoute><AdminLayout/></ProtectedRoute>}>
      <Route path="/" element={<AdminDashboard/>}/>
      <Route path="/geography/states" element={<GeographyPage/>}/>
      <Route path="/geography/districts" element={<GeographyPage/>}/>
      <Route path="/geography/revenue-units" element={<GeographyPage/>}/>
      <Route path="/geography/villages" element={<GeographyPage/>}/>
      <Route path="/geography/habitations" element={<GeographyPage/>}/>
      <Route path="/geography/local-bodies" element={<GeographyPage/>}/>
      <Route path="/geography/wards" element={<GeographyPage/>}/>
      <Route path="/geography/polling-stations" element={<GeographyPage/>}/>
      <Route path="/geography/parliamentary-constituencies" element={<GeographyPage/>}/>
      <Route path="/geography/assembly-constituencies" element={<GeographyPage/>}/>
      <Route path="/geography/geographical-mappings" element={<GeographyPage/>}/>
      <Route path="/geography/geo-links" element={<GeographyPage/>}/>
      <Route path="/post-offices" element={<PostOfficesPage/>}/>
      <Route path="/representatives" element={<RepresentativesPage/>}/>
      <Route path="/representatives/:resource" element={<RepresentativesPage/>}/>
      <Route path="/members" element={<MembersPage/>}/>
      <Route path="/members/:resource" element={<MembersPage/>}/>
      <Route path="/volunteers" element={<VolunteersPage/>}/>
      <Route path="/volunteers/:resource" element={<VolunteersPage/>}/>
      <Route path="/local-issues" element={<IssuesPage/>}/>
      <Route path="/local-issues/:resource" element={<IssuesPage/>}/>
      <Route path="/local-issues/attachments" element={<IssueAttachmentsPage/>}/>
      <Route path="/organisation" element={<OrganisationPage/>}/>
      <Route path="/organisation/:resource" element={<OrganisationPage/>}/>
      <Route path="/imports" element={<ImportsPage/>}/>
      <Route path="/reports" element={<ReportsPage/>}/>
      <Route path="/audit" element={<AuditPage/>}/>
      <Route path="/audit/:resource" element={<AuditPage/>}/>
      <Route path="/access-control" element={<AccessControlPage/>}/>
      <Route path="/access-control/:resource" element={<AccessControlPage/>}/>
      <Route path="/system-admin" element={<SystemAdminPage/>}/>
      <Route path="/system-admin/response-codes" element={<ResponseCodesPage/>}/>
      <Route path="/system-admin/trash" element={<TrashPage/>}/>
      <Route path="/system-admin/:resource" element={<SystemAdminPage/>}/>
      <Route path="/site-branding" element={<SiteBrandingPage/>}/>
      <Route path="/account" element={<AccountSecurityPage/>}/>
      <Route path="/account/:resource" element={<AccountSecurityPage/>}/>
      <Route path="*" element={<NotFoundPage/>}/>
    </Route>
  </Routes></Suspense>;
}
