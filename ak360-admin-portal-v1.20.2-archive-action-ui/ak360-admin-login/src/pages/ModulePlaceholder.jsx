import React from 'react';
import { useLocation } from 'react-router-dom';
import { Construction, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function ModulePlaceholder() {
  const location = useLocation(); const navigate = useNavigate();
  const title = location.pathname.split('/').filter(Boolean).slice(-1)[0]?.replaceAll('-', ' ').replace(/\b\w/g, c => c.toUpperCase()) || 'Module';
  return <div className="module-placeholder"><div className="placeholder-icon"><Construction size={25}/></div><div className="page-eyebrow">AK360 MODULE</div><h1>{title}</h1><p>This route is registered in the admin navigation. Its list, detail and form screens will be connected to the documented API endpoints in the module implementation phase.</p><div className="placeholder-route">{location.pathname}</div><button className="refresh-button" onClick={() => navigate(-1)}><ArrowLeft size={15}/> Go back</button></div>;
}
