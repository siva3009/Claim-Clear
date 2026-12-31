import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Copy, Download, Mail, PenLine, Save } from 'lucide-react';
import art from '../assets/submit.svg';
import { CardHead, Loading, Note, Page } from '../components/ui.jsx';
import { request } from '../lib/api.js';
import { clause, money } from '../lib/policy.js';
import { useLoad, useStore } from '../lib/store.jsx';

export default function Letter() {
  const { id } = useParams(), nav = useNavigate(), { setToast } = useStore(), { data: c, error, reload } = useLoad(`/claims/${id}`);
  const [pick, setPick] = useState(null), [d, setD] = useState({}), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const now = d[pick] || { text: '' }, open = c && c.stage === 3 ? c.lines.filter(l => l.you > 0) : [];
  // Each amount keeps its own draft, so switching never loses edits.
  const draft = async key => { setPick(key); setMsg(''); if (d[key]) return; setBusy(true); try { const x = await request('POST', '/letter-draft', { claimId: id, line: key }); setD(o => ({ ...o, [key]: x })); } catch (e) { setMsg(e.message); } setBusy(false); };
  useEffect(() => { if (c && pick === null) draft(open[0]?.key || 'claim'); }, [c]);
  if (!c) return <Loading error={error} retry={reload} />;
  const line = c.lines.find(l => l.key === pick), rule = line?.clause && clause(line.clause);
  const copy = async () => { try { await navigator.clipboard.writeText(now.text); setToast('Letter copied'); } catch { setMsg('Your browser blocked copying. Select the text and copy it.'); } };
  const save = async () => { try { await request('POST', `/claims/${id}/letters`, { text: now.text }); setToast('Letter saved with the claim'); nav(`/app/claims/${id}`); } catch (e) { setMsg(e.message); } };
  return <Page title="Query letter" sub={`${c.id}, ${c.treatment}, ${c.hospital}`} back={[`/app/claims/${id}`, 'Back to claim']} art={art}>
    <div className="grid items-start gap-6 lg:grid-cols-[2fr_3fr]"><section className="card"><CardHead icon={Mail}>{open.length ? 'Choose an amount' : 'Claim details'}</CardHead>
      {open.length ? <fieldset className="mt-4"><legend className="mb-4 text-[1.0625rem] text-muted">Which unpaid amount do you want to ask about?</legend><div className="space-y-3">{open.map(l => <label key={l.key} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 has-focus-visible:outline-3 ${pick === l.key ? 'border-primary bg-tint ring-1 ring-primary' : 'border-field'}`}><input type="radio" name="line" className="size-5 shrink-0 accent-primary" checked={pick === l.key} onChange={() => draft(l.key)} /><span className="flex-1"><span className="block text-[1.0625rem] leading-tight font-semibold">{l.name}</span><span className="text-muted">{l.clause ? `Clause ${l.clause}` : 'No clause found'}</span></span><strong className="text-lg font-semibold">{money(l.you)}</strong></label>)}</div></fieldset>
        : <p className="mt-4 text-lg text-muted">{c.stage === 3 ? `Your claim was paid in full (${money(c.billed)}). You can ask how it was worked out.` : `Your ${money(c.billed)} claim is not paid yet. You can ask for a status update.`}</p>}
      {rule && <div className="mt-5 rounded-xl bg-tint p-4"><p className="font-semibold">What clause {rule.id} says</p><p>{rule.text}</p><p className="mt-2 text-muted">If this explains the amount, a letter may not change it.</p></div>}</section>
      <section className="card"><CardHead icon={PenLine}>{busy ? 'Writing your letter' : 'Edit your letter'}</CardHead><p className="mt-4 text-[1.0625rem] text-muted">Read the draft and change anything. ClaimClear never sends it for you.</p>
        <textarea id="letter" aria-label="Letter draft" aria-busy={busy} rows={15} className="my-5! p-4! text-[1.0625rem] leading-snug" value={now.text} onChange={e => setD({ ...d, [pick]: { ...now, text: e.target.value } })} />
        {msg && <div className="mb-4"><Note tone="bad" role="alert">{msg}</Note></div>}
        <div className="flex flex-wrap gap-3"><button className="btn" disabled={!now.text.trim()} onClick={copy}><Copy size={19} />Copy letter</button><a className="btn quiet" download={`${c.id}-query.txt`} href={`data:text/plain;charset=utf-8,${encodeURIComponent(now.text)}`}><Download size={19} />Download</a><button className="btn quiet" disabled={!now.text.trim()} onClick={save}><Save size={19} />Save with the claim</button></div>
        <p className="mt-3 text-muted">{now.by === 'ai' ? 'Drafted by AI, with the amounts checked.' : 'Drafted from your claim by fixed rules, not by AI.'}</p></section></div></Page>;
}
