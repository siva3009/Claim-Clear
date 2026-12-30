import { useState } from 'react';
import { request } from '../lib/api.js';
import { shrink } from '../lib/ai.js';
import { money } from '../lib/policy.js';
import Icon from './Icon.jsx';
import { Note } from './ui.jsx';

// The AI only copies the lines. The fixed rules work out who pays.
export default function BillPhoto({ onCosts }) {
  const [s, setS] = useState({});
  const read = async e => { const file = e.target.files[0]; e.target.value = ''; if (!file) return; setS({ busy: true });
    try { const r = await request('POST', '/bill-read', { image: await shrink(file) }); onCosts(r.costs); setS({ done: r }); }
    catch (x) { setS({ error: x.message.includes('not connected') ? 'Reading photos needs AI, which is not connected here. Type the costs below.' : x.message.startsWith('No amounts') ? x.message : 'That photo could not be read. Type the costs below.' }); } };
  return <div className="stack tight"><label className="btn line" style={{ width: 'fit-content', position: 'relative' }}><Icon name="camera" />{s.busy ? 'Reading your bill' : 'Read a photo of my bill'}<input className="sr" type="file" accept="image/*" disabled={s.busy} onChange={read} /></label>
    <div aria-live="polite">{s.error && <Note tone="warn" icon="alert">{s.error}</Note>}{s.done && <Note tone={s.done.mismatch ? 'warn' : 'ok'} icon={s.done.mismatch ? 'alert' : 'check'}>{s.done.mismatch ? `The lines add up to ${money(s.done.sum)} but the bill says ${money(s.done.total)}. Check each amount.` : 'Bill read by AI. Check each amount before you rely on it.'}</Note>}</div></div>;
}
