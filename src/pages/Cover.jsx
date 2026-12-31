import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Ambulance, ArrowRight, BedDouble, BookOpen, CalendarDays, ChevronRight, CircleCheck, CircleMinus, CircleX, ClipboardCheck, Eye, Hand, HeartPulse, History, Search, ShieldCheck, Sparkles, Stethoscope, X } from 'lucide-react';
import art from '../assets/cover.svg';
import { CardHead, Foot, Note, Page } from '../components/ui.jsx';
import { request } from '../lib/api.js';
import { clause, CLAUSES, findClause } from '../lib/policy.js';

const ICONS = { '3.4': Eye, '3.1': Stethoscope, '2.1': BedDouble, '2.2': HeartPulse, '2.6': Ambulance, '4.1': ClipboardCheck, '4.3': CalendarDays, '5.2': Sparkles, '5.7': Hand, '6.1': History };
const LIST = ['3.4', '3.1', '2.1', '2.2', '2.6', '4.1', '4.3', '5.2', '5.7', '6.1'].map(clause);
const LOOK = { 'Partly covered': [CircleMinus, 'bg-warnsoft text-warn'], 'Approval needed': [ClipboardCheck, 'bg-warnsoft text-warn'], '30 days': [CalendarDays, 'bg-soft text-link'], 'Not covered': [CircleX, 'bg-badsoft text-bad'], 'Covered after 3 years': [CircleCheck, 'bg-oksoft text-ok'] };
export default function Cover() {
  const [params] = useSearchParams(), [q, setQ] = useState(params.get('q') || ''), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [asked, setAsked] = useState(false), out = useRef();
  // by: '' picked from the list, 'rules' words matched, 'ai' answered by AI and checked.
  const [now, setNow] = useState({ clause: '3.4', by: '' });
  const show = a => { setNow(a); setAsked(true); requestAnimationFrame(() => { out.current?.focus({ preventScroll: true }); if (innerWidth < 1024) out.current?.scrollIntoView({ block: 'start' }); }); };
  const ask = async text => { text = text.trim(); if (!text) return setErr('Type a treatment, an item or a question'); setErr(''); setBusy(true); try { show((await request('POST', '/questions', { text }))[0]); } catch (e) { setErr(e.message); } setBusy(false); };
  useEffect(() => { if (q) ask(q); }, []);
  const typed = q.trim().toLowerCase(), hits = typed && !asked ? CLAUSES.filter(c => `${c.title} ${c.words.join(' ')} ${c.id}`.toLowerCase().includes(typed) || c === findClause(typed)) : [], list = hits.length ? hits : LIST;
  const c = now.clause && clause(now.clause), [Icon, look] = c ? LOOK[c.label] : [];
  return <Page title="Check my cover" sub="Find out what your plan covers and why." back={['/app', 'Back to home']} art={art}>
    <div className="grid items-start gap-6 lg:grid-cols-[2fr_3fr]">
      <section className="card"><form role="search" noValidate onSubmit={e => { e.preventDefault(); ask(q); }}><label htmlFor="ask" className="text-[1.5625rem] font-semibold tracking-tight">Search your cover</label>
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-field p-1.5 pl-4 focus-within:ring-3 focus-within:ring-primary"><Search className="text-muted" size={21} />
          <input id="ask" aria-label="Treatment, item or question" aria-invalid={!!err} aria-describedby={err ? 'ask-e' : undefined} placeholder="Cataract surgery" autoComplete="off" maxLength={300} className="mt-0! min-h-11! flex-1 border-0! p-0! text-lg shadow-none! outline-none!" value={q} onChange={e => { setQ(e.target.value); setAsked(false); setErr(''); }} />
          {q && <button type="button" aria-label="Clear search" className="p-2 text-muted" onClick={() => { setQ(''); setAsked(false); document.getElementById('ask').focus(); }}><X size={20} /></button>}
          <button aria-label="Search" disabled={busy} className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary text-white hover:bg-deep"><ArrowRight size={22} /></button></div>
        <p id="ask-e" className={err ? 'mt-2 font-semibold text-bad' : 'mt-2 text-muted'}>{err || 'You can type a full question.'}</p></form>
        <h2 className="mt-5 mb-2 text-lg font-semibold">{hits.length ? 'Matching items' : 'Policy items'}</h2>
        <div className="space-y-1">{list.map(x => { const I = ICONS[x.id], on = now.clause === x.id; return <button key={x.id} aria-pressed={on} onClick={() => { setQ(''); show({ clause: x.id, by: '' }); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-lg font-medium hover:bg-tint aria-pressed:bg-soft aria-pressed:text-link"><I size={21} className={on ? '' : 'text-muted'} />{x.title}<ChevronRight className="ml-auto" size={19} /></button>; })}</div></section>
      <section ref={out} tabIndex={-1} aria-label="Coverage result" aria-live="polite" className="card scroll-mt-4"><CardHead icon={ShieldCheck}><span><span className="block text-sm leading-tight font-normal tracking-normal text-muted">Your plan</span><span className="block text-xl leading-tight">Essential Plus</span></span></CardHead>
        <div className="mt-6 border-t border-rule pt-6">{asked && now.by && now.text && <p className="mb-2 text-muted [overflow-wrap:anywhere]">You asked: {now.text}</p>}
        {c ? <><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-[1.8125rem] leading-tight font-semibold tracking-tight sm:text-[2.125rem]">{c.title}</h2><span className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[1.0625rem] font-semibold ${look}`}><Icon size={20} />{c.label}</span></div>
          <p className="mt-5 text-2xl leading-tight font-semibold">{c.short}</p><h3 className="mt-5 text-xl font-semibold">What this means</h3><p className="mt-1 text-lg leading-snug text-muted">{now.answer || c.plain}</p>
          <div className="mt-6 rounded-2xl bg-tint p-5"><h3 className="flex items-center gap-2 text-lg font-semibold text-link"><BookOpen size={20} />Clause {c.id}</h3><p className="mt-2 text-[1.0625rem] leading-snug">{c.text}</p></div></>
          : <><h2 className="text-[1.8125rem] font-semibold">Not sure</h2><p className="my-3 text-lg text-muted">{now.answer || 'The sample policy does not say.'}</p><Note tone="warn">A missing treatment does not mean it is left out. Ask your insurer before you decide.</Note></>}
        {now.by && <p className="mt-4 text-muted">{now.by === 'ai' ? 'Answered by AI, then checked against the policy. It can still be wrong.' : 'Found by matching your words to the policy, not by AI.'}</p>}</div></section></div>
    <Foot>This is a sample policy. Confirm your cover with your insurer before booking treatment.</Foot></Page>;
}
