import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../components/Icon.jsx';
import { Mark, Meter, Owed } from '../components/ui.jsx';
import { clause, CLAUSES, EXAMPLE_COSTS, estimate, LIMITS, money } from '../lib/policy.js';

function HeroBill() {
  const [rate, setRate] = useState(6000), r = estimate({ ...EXAMPLE_COSTS, roomRate: rate }, 234000);
  return <div className="sheet bill paper narrow stack">
    <div className="row between base"><b>Sample City Hospital</b><span className="num">Final bill {money(r.billed)}</span></div>
    <ul className="ledger">{r.lines.map(l => <li key={l.key} style={{ padding: '12px 0' }}><h3>{l.name}</h3><span className="num">{l.you ? <Mark>{money(l.you)}</Mark> : money(0)}</span><p className="why muted small">{l.why} Clause {l.clause}</p></li>)}<li className="total"><span style={{ alignSelf: 'end' }}>Your share</span><span className="big" aria-live="polite"><Mark>{money(r.you)}</Mark></span></li></ul>
    <div><label htmlFor="rate" className="row between"><b>Try a different room</b><span className="num">{money(rate)} a day</span></label><input id="rate" type="range" min="2000" max="12000" step="500" value={rate} onChange={e => setRate(+e.target.value)} />
      <p className="muted small">{rate > LIMITS.roomDay ? `The plan stops at ${money(LIMITS.roomDay)} a day. You pay the other ${money(rate - LIMITS.roomDay)}.` : `Within the plan’s ${money(LIMITS.roomDay)} a day, so the room costs you nothing.`}</p></div>
  </div>;
}
export default function Landing() {
  useEffect(() => { document.title = 'ClaimClear: see what you pay and why'; }, []);
  const eye = clause('3.4');
  return <>
    <div className="yellow"><header className="bar"><div className="wrap"><Link className="brand" to="/"><Logo />ClaimClear</Link><span className="grow" /><Link className="end" to="/sign-in">Sign in</Link></div></header>
      <section className="wrap hero"><div className="stack" style={{ gap: 28 }}><h1>See what you pay, and why, on every line of the bill</h1><p className="lead">ClaimClear marks your share of a hospital bill and puts the policy rule beside it.</p>
        <div className="row flow"><Link className="btn" to="/sign-in" state={{ from: '/app/estimate' }}>Read a sample bill</Link></div></div><HeroBill /></section></div>
    <main>
      <section className="sec"><div className="wrap stack" style={{ gap: 40 }}><h2>Answers to the questions people ask about a claim</h2>
        <ul className="qa">
          <li><h3>Is it covered?</h3><div className="stack tight"><p className="verdict">{eye.short}</p><p className="quote"><b>Clause {eye.id}.</b> {eye.text}</p></div></li>
          <li><h3>Where is my claim?</h3><Meter stage={2} /></li>
          <li><h3>Why was some of it not paid?</h3><Owed plan={66000} you={15000} label="You pay" /></li>
          <li><h3>What do I say to the insurer?</h3><p className="quote">The bill for room rent was ₹18,000. The plan pays ₹12,000 and I am asked to pay ₹6,000, under clause 2.1. Please confirm how this amount was worked out.</p></li>
        </ul></div></section>
      <section className="sec" style={{ background: 'var(--sheet)' }}><div className="wrap stack" style={{ gap: 32 }}><h2>The whole sample policy fits on one page</h2>
        <ul className="rules">{CLAUSES.map(c => <li key={c.id}><span className="id">{c.id}</span><b>{c.title}</b><p>{c.text}</p></li>)}</ul></div></section>
    </main>
    <footer className="wrap foot"><p>ClaimClear is a student project. The policy, hospitals, bills and claims are made up. It is not connected to any insurer and does not give insurance advice.</p><p>Started from a Prince Spark Academy starter kit and built with AI help.</p></footer>
  </>;
}
