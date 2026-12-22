import React from 'react';
export default function TableLoadingRows({ colSpan = 5, label = 'Loading records…' }) {
  return <tr className="table-loading-row"><td colSpan={colSpan}><div className="table-loading-content" role="status" aria-live="polite"><span className="table-loading-spinner"/><span>{label}</span></div></td></tr>;
}
