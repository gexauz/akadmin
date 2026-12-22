import React from 'react';
import { Download } from 'lucide-react';

function csvCell(value) {
  const text = value == null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);
  // Neutralise spreadsheet formulas while preserving ordinary text.
  const safe = /^[=+@\-\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function downloadCsv(rows, columns, filename = 'ak360-export.csv') {
  if (!Array.isArray(rows) || rows.length === 0) return false;
  const keys = (columns?.length ? columns : Object.keys(rows[0] || {})).map(c => typeof c === 'string' ? c : c.key);
  const labels = (columns?.length ? columns : keys).map(c => typeof c === 'string' ? c.replaceAll('_', ' ') : c.label || c.key);
  const lines = [labels.map(csvCell).join(','), ...rows.map(row => keys.map(key => csvCell(row?.[key])).join(','))];
  const blob = new Blob(['\uFEFF', lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename.toLowerCase().endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  return true;
}

export default function CsvExportButton({ rows, columns, filename = 'ak360-export.csv' }) {
  const disabled = !Array.isArray(rows) || rows.length === 0;
  return <button type="button" className="geo-export-button" disabled={disabled} title={disabled ? 'No rows to export' : `Export ${rows.length} visible rows to CSV`} onClick={() => downloadCsv(rows, columns, filename)}><Download size={15}/> Export CSV</button>;
}

export function statusTone(value) {
  const v = String(value ?? '').toLowerCase().replaceAll('-', '_').replaceAll(' ', '_');
  if (['active','enabled','verified','committed','resolved','succeeded','success','valid','current','approved'].includes(v)) return 'is-active';
  if (['inactive','disabled','archived','rejected','failed','failure','cancelled','canceled','invalid','closed','critical','high'].includes(v)) return 'is-danger';
  if (['pending','pending_review','unknown','unverified','draft','uploaded','mapped','validated','started','proposed','in_follow_up','medium'].includes(v)) return 'is-pending';
  return 'is-info';
}
