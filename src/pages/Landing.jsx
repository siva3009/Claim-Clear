import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import calculator from '../assets/calculator.svg';
import cover from '../assets/cover.svg';
import submit from '../assets/submit.svg';
import tracker from '../assets/tracker.svg';
import { Brand, PlanAndYou } from '../components/ui.jsx';
import { CLAUSES, estimate, EXAMPLE_COSTS, LIMITS, money } from '../lib/policy.js';

const JOBS = [[cover, 'Is it covered?', 'Cataract surgery: yes, up to ₹30,000 for each eye. That is clause 3.4.'], [submit, 'How do I claim?', 'Add your bill, check the amounts, then add your discharge summary and ID.'], [tracker, 'Why was some of it not paid?', 'Room rent stops at ₹4,000 a day, so a ₹6,000 room leaves ₹2,000 a day to you.'], [calculator, 'What do I tell the insurer?', 'Pick the unpaid amount. The letter comes with your claim number and the clause.']];
function TryRoom() {
  const [rate, setRate] = useState(6000), r = estimate({ ...EXAMPLE_COSTS, roomRate: rate });
  return <div className="card text-ink"><p className="mb-4 flex justify-between text-lg font-semibold">A sample hospital bill <span>{money(r.billed)}</span></p><PlanAndYou plan={r.insurer} you={r.you} tall />
    <label htmlFor="rate" className="mt-6 flex justify-between border-t border-rule pt-5 text-lg font-semibold">Try a different room <span>{money(rate)} a day</span></label><input id="rate" type="range" min="2000" max="12000" step="500" value={rate} onChange={e => setRate(+e.target.value)} className="my-3 h-8 w-full accent-primary" />
    <p className="min-h-12 text-muted" aria-live="polite">{rate > LIMITS.roomDay ? `The plan stops at ${money(LIMITS.roomDay)} a day. You pay the other ${money(rate - LIMITS.roomDay)} (clause 2.1).` : `Within the plan’s ${money(LIMITS.roomDay)} a day, so the room costs you nothing.`}</p></div>;
}
export default function Landing() {
  useEffect(() => { document.title = 'ClaimClear: see what you pay and why'; }, []);
  return <><header className="bg-sheet"><div className="mx-auto flex h-18 max-w-[1200px] items-center justify-between px-5 md:h-20 md:px-8"><Brand to="/" /><Link className="textlink" to="/sign-in">Sign in</Link></div></header>
    <main className="mx-auto max-w-[1200px] space-y-12 px-5 py-6 md:space-y-16 md:px-8 md:py-10">
      <section className="grid items-center gap-8 rounded-3xl bg-[#3b3bd6] p-6 text-white md:p-12 lg:grid-cols-[1fr_1fr] lg:gap-14"><div><h1 className="text-[2.5rem] leading-[1.05] font-semibold tracking-[-.035em] text-balance md:text-[3.75rem]">See what you pay, and why</h1><p className="mt-4 max-w-[34ch] text-xl leading-snug">ClaimClear splits a hospital bill between you and your plan, with the policy clause beside every amount.</p><Link className="mt-7 inline-flex min-h-13 items-center gap-2 rounded-full bg-white px-6 text-lg font-semibold text-[#3b3bd6] hover:bg-indigo-50 focus-visible:outline-white" to="/sign-in">Try it with sample data <ArrowRight size={20} /></Link></div><TryRoom /></section>
      <section><h2 className="mb-5 text-[1.875rem] font-semibold tracking-tight md:text-[2.25rem]">Answers to four claim questions</h2><ul className="grid gap-4 md:grid-cols-2 md:gap-6">{JOBS.map(([img, q, a]) => <li key={q} className="flex items-center gap-5 rounded-3xl bg-sheet p-5 md:p-7"><img src={img} alt="" className="w-28 shrink-0 md:w-40" /><div><h3 className="text-[1.375rem] leading-tight font-semibold tracking-tight">{q}</h3><p className="mt-2 text-[1.0625rem] leading-snug text-muted">{a}</p></div></li>)}</ul></section>
      <section className="card"><h2 className="mb-3 text-[1.875rem] font-semibold tracking-tight">The whole sample policy</h2><ul className="gap-x-12 md:grid md:grid-cols-2">{CLAUSES.map(c => <li key={c.id} className="flex gap-4 border-b border-rule py-4 text-[1.0625rem]"><strong className="w-8 shrink-0 font-semibold text-link">{c.id}</strong><span><strong className="block font-semibold">{c.title}</strong>{c.text}</span></li>)}</ul></section></main>
    <footer className="mx-auto max-w-[1200px] px-5 pb-10 text-muted md:px-8"><p>ClaimClear is a student project. The policy, hospitals, bills and claims are made up. It is not connected to any insurer and does not give insurance advice.</p><p className="mt-2">Started from a Prince Spark Academy starter kit. Designed in Figma Make and built with AI help.</p></footer></>;
}
