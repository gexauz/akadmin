import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Home, SearchX } from 'lucide-react';

export default function NotFoundPage(){
  const location = useLocation();
  return <main className="not-found-page">
    <div className="not-found-content">
      <div className="not-found-art" aria-hidden="true">
        <div className="not-found-cloud cloud-one"/><div className="not-found-cloud cloud-two"/>
        <div className="not-found-document"><span/><span/><span/><i>!</i></div>
        <div className="not-found-number"><b>4</b><span>0</span><b>4</b></div>
        <div className="not-found-ground"/>
      </div>
      <span className="not-found-kicker">AK360 · SYSTEM RESPONSE</span>
      <h1>Page not found</h1>
      <p>The page you requested could not be found. Check the address or return to your dashboard.</p>
      <code className="not-found-path">{location.pathname}</code>
      <div className="not-found-actions">
        <button className="error-action-secondary" onClick={()=>window.history.back()}><ArrowLeft size={16}/> Go back</button>
        <Link className="error-action-primary" to="/"><Home size={16}/> Go to dashboard</Link>
      </div>
      <small className="not-found-foot">Error 404 · The requested page is unavailable</small>
    </div>
  </main>;
}
