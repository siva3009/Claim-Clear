import { Link, useParams } from 'react-router-dom';
import { Check, Clock3, FileText, Mail, PenLine, Printer, ReceiptText } from 'lucide-react';
import art from '../assets/tracker.svg';
import { CardHead, Clause, day, Loading, Note, Page, PlanAndYou, Split, Status } from '../components/ui.jsx';
import { fileUrl, request } from '../lib/api.js';
import { money } from '../lib/policy.js';
import { useLoad } from '../lib/store.jsx';

const steps = c => [['Claim submitted', 'We saved your claim.'], ['In review', c.stage === 1 ? 'Your insurer is checking your cover.' : 'Your insurer checked your cover.'], ['Claim approved', c.stage > 1 ? 'Your insurer confirmed the amount covered.' : 'Waiting for a decision.'], ['Payment sent', c.stage === 3 ? `${money(c.insurer)} was paid.` : 'No payment has been sent yet.']];
export default function Claim() {
  const { id } = useParams(), { data: c, error, reload, set } = useLoad(`/claims/${id}`);
  if (!c) return <Loading error={error} retry={reload} />;
  const paid = c.stage === 3, decided = c.stage > 1, unpaid = c.lines.filter(l => l.you > 0), capped = c.lines.reduce((s, l) => s + l.paid, 0) - c.insurer;
  return <Page title="Claim tracker" badge={<Status stage={c.stage} big />} sub={`${c.treatment}, ${c.hospital}. Claim ${c.id}`} back={['/app/claims', 'All claims']} art={art}>
    <div className="grid items-start gap-5 lg:grid-cols-[2fr_3fr] lg:gap-6">
      <div className="grid gap-5 lg:gap-6"><section className="card"><CardHead icon={Clock3}>Claim timeline</CardHead>
        <ol className="mt-6">{steps(c).map(([label, text], i) => { const done = i < c.stage || paid, now = i === c.stage && !paid; return <li key={label} aria-current={now ? 'step' : undefined} className="relative flex gap-3 pb-7 last:pb-0 sm:gap-4">
          {i < 3 && <span className={`absolute top-8 bottom-0 left-[15px] w-0.5 ${i < c.stage ? 'bg-primary' : 'bg-rule'}`} />}
          <span className={`z-1 grid size-8 shrink-0 place-items-center rounded-full ${done ? (i === 3 ? 'bg-[#0f7b5f] text-white' : 'bg-primary text-white') : now ? 'bg-soft text-link' : 'border-2 border-rule text-muted'}`}>{done ? <Check size={19} strokeWidth={3} /> : now ? <Clock3 size={20} /> : i + 1}</span>
          <div className="flex-1"><div className="flex flex-wrap items-center justify-between gap-x-2"><h3 className="text-lg leading-8 font-semibold">{label}</h3>{c.dates?.[i] && <span className="text-[0.9375rem] text-muted">{day(c.dates[i])}</span>}</div><p className="leading-snug text-muted">{now && 'You are here. '}{text}</p></div></li>; })}</ol>
        {!paid && <button className="textlink no-print mt-4" onClick={async () => set(await request('POST', `/claims/${id}/advance`))}>Show next stage (demo)</button>}</section>
        <section className="card"><CardHead icon={FileText}>Papers sent</CardHead><ul className="mt-4 divide-y divide-rule">{c.documents.map(d => <li key={d.name} className="flex flex-wrap justify-between gap-x-3 py-3"><span className="font-medium">{d.name}</span>{d.id ? <a className="font-medium text-link [overflow-wrap:anywhere] hover:underline" href={fileUrl(d.id)} target="_blank" rel="noreferrer">{d.file}<span className="sr-only"> (opens in a new tab)</span></a> : <span className="text-muted [overflow-wrap:anywhere]">{d.file}</span>}</li>)}</ul>
          {c.letters.map((l, i) => <details key={i} className="mt-2"><summary className="cursor-pointer py-2 font-medium text-link">Letter saved {day(l.date)}</summary><p className="rounded-xl bg-tint p-4 whitespace-pre-wrap">{l.text}</p></details>)}</section></div>
      <section className="card"><CardHead icon={ReceiptText}>Payment summary</CardHead>
        {paid ? <><dl className="mt-6 mb-5 flex flex-wrap justify-between gap-2 text-[0.9375rem] font-medium sm:text-lg">{[['Claimed', c.billed, ''], ['Plan paid', c.insurer, 'text-plan'], ['Not paid', c.you, '']].map(([k, v, look], i) => <div key={k} className={look}><dt>{k}</dt><dd className={`mt-1 text-[1.375rem] leading-tight font-semibold tracking-tight sm:text-[2.125rem] ${i === 2 && v ? 'mark' : ''}`}>{money(v)}</dd></div>)}</dl><Split plan={c.insurer} you={c.you} /></>
          : <><div className="mt-6 mb-3 flex items-center justify-between gap-3 text-lg"><span className="text-muted">Claimed</span><strong className="text-[1.375rem] font-semibold">{money(c.billed)}</strong></div><div className="mb-5"><Note>{decided ? 'Approved, but not paid yet.' : 'Not decided yet.'} This is our estimate from your bill.</Note></div><PlanAndYou plan={c.insurer} you={c.you} /></>}
        <h3 className="mt-6 border-t border-rule pt-5 text-[1.375rem] font-semibold tracking-tight">{!c.you ? (paid ? 'Paid in full' : 'The plan should pay all of it') : paid ? 'Why wasn’t this paid?' : 'Why you may pay part of it'}</h3>
        {!c.you && c.lines.map(l => <div key={l.key} className="mt-3"><p className="text-lg text-muted">{l.name}: {l.why}</p><Clause id={l.clause} /></div>)}
        {c.you > 0 && <ul className="mt-2 divide-y divide-rule">{unpaid.map(l => <li key={l.key} className="py-4"><div className="flex flex-wrap justify-between gap-x-3 text-lg font-semibold"><h4>{l.name}</h4><span className="mark">{money(l.you)}</span></div><p className="mt-1 leading-snug">{l.why}</p><p className="text-muted">Billed {money(l.billed)}, plan pays {money(l.paid)}.</p><Clause id={l.clause} /></li>)}</ul>}
        {capped > 0 && <Note tone="warn">{money(capped)} more is yours to pay, because this claim uses all the cover left this year.</Note>}
        <button className="textlink no-print mt-2" onClick={() => window.print()}><Printer size={19} />Print this claim</button></section></div>
    <section className="card no-print mt-6 flex flex-col gap-5 md:flex-row md:items-center"><span className="hidden size-14 place-items-center rounded-2xl bg-soft text-link md:grid"><Mail size={28} /></span><div className="flex-1"><h2 className="text-[1.4375rem] font-semibold tracking-tight">Have a question about this claim?</h2><p className="text-[1.0625rem] text-muted">Ask your insurer to explain the {paid ? 'payment' : 'status'} in writing.</p></div>
      <Link className="btn" to={`/app/claims/${id}/letter`}><PenLine size={21} />Write a query letter</Link></section></Page>;
}
