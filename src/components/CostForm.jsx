import { Field } from './ui.jsx';
import { useState } from 'react';
import Icon from './Icon.jsx';
import { money } from '../lib/policy.js';

// The same cost fields are used on the estimate page and in a new claim.
export default function CostForm({ value, onChange, errors = {} }) {
  const [icu, setIcu] = useState(!!(value.icuRate || value.icuDays));
  const set = (k, v) => onChange({ ...value, [k]: v });
  const f = (k, label, rupee = true, extra = {}) => <Field label={label} rupee={rupee} inputMode="numeric" maxLength={rupee ? 8 : 3} value={value[k]} error={errors[k]} onChange={e => set(k, e.target.value.replace(/\D/g, ''))} {...extra} />;
  const chip = (label, on, pick) => <button type="button" className="pick" aria-pressed={on} onClick={pick}>{label}</button>;
  return <div className="stack">
    <div className="picks" role="group" aria-label="Treatment type">{chip('Surgery', value.kind === 'surgery', () => set('kind', 'surgery'))}{chip('Cataract surgery', value.kind === 'cataract', () => set('kind', 'cataract'))}</div>
    {value.kind === 'cataract' && <div className="picks" role="group" aria-label="Number of eyes">{chip('1 eye', value.eyes === 1, () => set('eyes', 1))}{chip('2 eyes', value.eyes === 2, () => set('eyes', 2))}</div>}
    <div className="pair">{f('roomRate', 'Room rent per day')}{f('roomDays', 'Days in room', false)}</div>
    {f('surgery', 'Surgery charge')}
    <div className="pair">{f('consumables', 'Gloves and masks')}{f('ambulance', 'Ambulance', true, { placeholder: 'Optional' })}</div>
    {icu ? <div className="pair">{f('icuRate', 'ICU cost per day')}{f('icuDays', 'Days in ICU', false)}</div> : <button type="button" className="btn line" onClick={() => setIcu(true)}><Icon name="plus" size={20} />Add ICU costs</button>}
    {value.others.length > 0 && <div><b>Other items on the bill</b>{value.others.map((o, i) => <div className="doc" key={i}><span>{o.name}, {money(o.amount)}</span><button type="button" className="btn line" aria-label={`Remove ${o.name}`} onClick={() => set('others', value.others.filter((_, n) => n !== i))}>Remove</button></div>)}</div>}
    <div className="row between"><div><b id="pre">Illness from before you joined?</b><p className="muted small">Turn on if you have been in the plan for less than 3 years.</p></div><button type="button" className="switch" role="switch" aria-checked={value.pre} aria-labelledby="pre" onClick={() => set('pre', !value.pre)} /></div>
  </div>;
}
