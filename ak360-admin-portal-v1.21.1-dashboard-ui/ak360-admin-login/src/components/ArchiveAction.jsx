import React, { useState } from 'react';
import { Trash2, X, ShieldAlert } from 'lucide-react';

export default function ArchiveAction({ recordLabel = 'this record' }) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className="geo-row-delete" title="Archive record" aria-label={`Archive ${recordLabel}`} onClick={()=>setOpen(true)}>
      <Trash2 size={15}/>
    </button>
    {open && <div className="archive-info-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setOpen(false);}}>
      <section className="archive-info-modal" role="dialog" aria-modal="true" aria-labelledby="archive-info-title">
        <div className="archive-info-icon"><ShieldAlert size={22}/></div>
        <button className="archive-info-close" type="button" onClick={()=>setOpen(false)} aria-label="Close"><X size={18}/></button>
        <h2 id="archive-info-title">Archive is not available yet</h2>
        <p>The AK360 API currently documents no archive or restore operation for this resource. This record has not been changed.</p>
        <div className="archive-info-note"><strong>Backend requirement</strong><span>Add an authorized soft-archive and restore contract before enabling this action. No permanent deletion will be performed.</span></div>
        <div className="archive-info-actions"><button type="button" className="geo-primary" onClick={()=>setOpen(false)}>Got it</button></div>
      </section>
    </div>}
  </>;
}
