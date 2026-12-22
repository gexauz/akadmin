import React from 'react';
import {
  UserRound, Hash, CalendarDays, MapPin, Phone, Mail, ShieldCheck,
  ToggleLeft, FileText, BriefcaseBusiness, Building2, Clock3, Link2,
  BadgeCheck, Info, Paperclip, Globe2, ClipboardList, KeyRound
} from 'lucide-react';

const groups = [
  { title: 'Basic information', icon: Info, test: /^(id|.*name.*|.*code|.*public_id|.*title|.*description)$/i },
  { title: 'Contact information', icon: Phone, test: /(phone|mobile|email|address|contact)/i },
  { title: 'Location & mapping', icon: MapPin, test: /(location|state|district|village|ward|pin|postal|latitude|longitude|constituency|office)/i },
  { title: 'Status & verification', icon: ShieldCheck, test: /(status|active|deleted|verified|approval|consent)/i },
  { title: 'Dates & timeline', icon: CalendarDays, test: /(date|_at$|_on$|time|expiry|effective|created|updated|joined|ended)/i },
  { title: 'Ownership & access', icon: KeyRound, test: /(user|role|permission|scope|member_id|volunteer_id|representative_id|assigned)/i },
  { title: 'Documents & references', icon: Paperclip, test: /(file|photo|image|attachment|url|source|reference|document)/i },
];
const fieldIcon = key => {
  if (/(name|user|member|volunteer|representative)/i.test(key)) return UserRound;
  if (/(date|_at$|_on$|time)/i.test(key)) return CalendarDays;
  if (/(phone|mobile)/i.test(key)) return Phone;
  if (/email/i.test(key)) return Mail;
  if (/(location|state|district|village|ward|pin|address)/i.test(key)) return MapPin;
  if (/(status|active|verified|consent)/i.test(key)) return BadgeCheck;
  if (/(file|photo|image|attachment)/i.test(key)) return Paperclip;
  if (/(url|source|reference)/i.test(key)) return Link2;
  if (/(office|organisation|unit)/i.test(key)) return Building2;
  if (/(role|permission|scope)/i.test(key)) return KeyRound;
  if (/description|note|reason/i.test(key)) return FileText;
  return Hash;
};
const label = key => String(key).replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase());
const valueText = value => {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (Array.isArray(value)) return value.length ? value.map(v => typeof v === 'object' ? JSON.stringify(v) : String(v)).join(', ') : '—';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};
export default function RecordDetails({ record = {}, fields, exclude = [] }) {
  const entries = (fields ? fields.map(f => [f.name, record?.[f.name], f.label]) : Object.entries(record || {}))
    .filter(([key]) => !exclude.includes(key) && record?.[key] !== undefined);
  const buckets = groups.map(g => ({...g, items: entries.filter(([key]) => g.test.test(key))}));
  const assigned = new Set(buckets.flatMap(g => g.items.map(([key]) => key)));
  const other = entries.filter(([key]) => !assigned.has(key));
  if (other.length) buckets.push({title:'Additional information',icon:ClipboardList,items:other});
  return <div className="record-details">
    {buckets.filter(g=>g.items.length).map(group => {
      const GroupIcon = group.icon;
      return <section className="record-detail-group" key={group.title}>
        <div className="record-detail-group-title"><span className="record-detail-group-icon"><GroupIcon size={16}/></span><h3>{group.title}</h3><span className="record-detail-count">{group.items.length}</span></div>
        <div className="record-detail-list">{group.items.map(([key,value,customLabel])=>{
          const Icon=fieldIcon(key);
          return <div className="record-detail-row" key={key}><span className="record-detail-field-icon"><Icon size={15}/></span><span className="record-detail-label">{customLabel || label(key)}</span><strong className="record-detail-value">{valueText(value)}</strong></div>;
        })}</div>
      </section>;
    })}
  </div>;
}
