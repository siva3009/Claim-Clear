import { useRef } from 'react';
import { money } from '../lib/policy.js';
import { Logo } from './Icon.jsx';
import { day } from './ui.jsx';

// The plan details a hospital desk asks for. Idea from our Figma AI (Make) home page.
export default function PlanCard({ name, plan }) {
  const ref = useRef();
  return <><button className="btn line" onClick={() => ref.current.showModal()}>Show my plan card</button>
    <dialog ref={ref} className="plan-card" aria-labelledby="plan-card" onClick={e => e.target === ref.current && ref.current.close()}><div>
      <header><Logo /><h2 id="plan-card">{plan.name}</h2></header>
      <dl><div className="wide"><dt>Member</dt><dd className="who">{name}</dd></div><div className="wide"><dt>Plan number</dt><dd className="num">{plan.number}</dd></div>
        <div><dt>Cover for the year</dt><dd className="num">{money(plan.sum)}</dd></div><div><dt>Ends</dt><dd>{day(plan.to)}</dd></div></dl>
      <p className="muted small">This is a sample card. A hospital cannot use it.</p>
      <button className="btn" onClick={() => ref.current.close()}>Close</button></div></dialog></>;
}
