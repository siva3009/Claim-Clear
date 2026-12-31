import { useRef, useState } from 'react';
import { ArrowRight, Calculator, ReceiptText, ShieldCheck } from 'lucide-react';
import art from '../assets/calculator.svg';
import { CardHead, Clause, Field, Foot, Loading, Note, Page, PlanAndYou } from '../components/ui.jsx';
import { costErrors, estimate, EXAMPLE_COSTS, money } from '../lib/policy.js';
import { useLoad } from '../lib/store.jsx';

const INPUTS = [['surgery', 'Surgery cost'], ['roomRate', 'Room rent per day'], ['roomDays', 'Room days'], ['icuRate', 'ICU per day'], ['icuDays', 'ICU days'], ['consumables', 'Gloves and masks'], ['ambulance', 'Ambulance']];
export const digits = v => v.replace(/\D/g, '').slice(0, 8);
export const grouped = v => v ? Number(v).toLocaleString('en-IN') : '';
// Used here and in Submit a claim.
export const Costs = ({ value, onChange, errors }) => <><div className="mt-4 grid grid-cols-2 gap-4">{INPUTS.map(([k, label]) => { const days = k.endsWith('Days'); return <Field key={k} label={label} rupee={!days} inputMode="numeric" placeholder="0" value={grouped(value[k])} error={errors[k]} className={k === 'surgery' ? 'col-span-2' : ''} onChange={e => onChange({ ...value, [k]: digits(e.target.value) })} />; })}</div>
  <label className="mt-5 flex items-start gap-3"><input type="checkbox" className="mt-1 size-5 shrink-0 accent-primary" checked={value.pre} onChange={e => onChange({ ...value, pre: e.target.checked })} /><span><span className="font-medium">This is for an illness I had before joining</span><br /><span className="text-muted">Tick only if you have been in the plan for less than 3 years (clause 6.1).</span></span></label></>;
export const Breakdown = ({ r }) => <div className="divide-y divide-rule">{r.lines.map(l => <div key={l.key} className="py-3"><div className="flex justify-between gap-4 text-[1.0625rem] sm:text-lg"><span><span className="font-semibold">{l.name}</span><span className="block text-base text-muted">Billed {money(l.billed)}</span></span><span className="text-right"><span className="block font-medium text-plan">Plan {money(l.paid)}</span><strong className="font-semibold">You {money(l.you)}</strong></span></div><p className="mt-1">{l.why}</p><Clause id={l.clause} /></div>)}</div>;

export default function Estimate() {
  const { data: pol, error, reload } = useLoad('/policy'), [f, setF] = useState(EXAMPLE_COSTS), [shown, setShown] = useState(EXAMPLE_COSTS), [err, setErr] = useState({}), out = useRef();
  if (!pol) return <Loading error={error} retry={reload} />;
  const r = estimate(shown, pol.left), kind = f.kind === 'cataract' ? 'cataract' + f.eyes : 'surgery';
  const go = e => { e.preventDefault(); const x = costErrors(f); setErr(x); if (Object.keys(x).length) return setTimeout(() => document.querySelector('[aria-invalid=true]')?.focus()); setShown(f); out.current?.focus({ preventScroll: true }); if (innerWidth < 1024) out.current?.scrollIntoView({ block: 'start' }); };
  return <Page title="What will I pay?" sub="See how you and your plan split the bill. An example is filled in." back={['/app', 'Back to home']} art={art}>
    <div className="grid items-start gap-6 lg:grid-cols-[2fr_3fr]">
      <form className="card" onSubmit={go} noValidate><CardHead icon={Calculator}>Estimate details</CardHead>
        <label className="mt-6 block text-lg font-medium">Treatment<select value={kind} onChange={e => setF({ ...f, kind: e.target.value.startsWith('cataract') ? 'cataract' : 'surgery', eyes: e.target.value === 'cataract2' ? 2 : 1 })}><option value="surgery">Surgery</option><option value="cataract1">Cataract surgery, 1 eye</option><option value="cataract2">Cataract surgery, 2 eyes</option></select></label>
        <Costs value={f} errors={err} onChange={v => { setF(v); setErr({}); }} />
        <button className="btn mt-7 w-full">Calculate estimate <ArrowRight size={21} /></button>
        <p className="mt-5 flex items-center justify-center gap-2 text-muted"><ShieldCheck size={18} className="text-link" />Cover left this year: <strong className="font-semibold text-ink">{money(pol.left)}</strong></p></form>
      <section ref={out} tabIndex={-1} aria-label="Bill breakdown" className="card scroll-mt-4"><CardHead icon={ReceiptText}>Bill breakdown</CardHead>
        <div aria-live="polite"><div className="mt-6 mb-3 flex items-center justify-between gap-3 text-lg"><span className="text-muted">Total bill</span><strong className="text-[1.375rem] font-semibold">{money(r.billed)}</strong></div><PlanAndYou plan={r.insurer} you={r.you} tall /></div>
        {r.over > 0 && <div className="mt-5"><Note tone="warn">{money(r.over)} is above the {money(pol.left)} left in your cover this year, so you pay it.</Note></div>}
        <h3 className="mt-5 border-t border-rule pt-5 text-xl font-semibold">How it adds up</h3><Breakdown r={r} /></section></div>
    <Foot>This is an estimate from a sample policy. Get approval before a planned stay (clause 4.1).</Foot></Page>;
}
