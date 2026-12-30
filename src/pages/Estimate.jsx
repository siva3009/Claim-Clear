import { useState } from 'react';
import BillPhoto from '../components/BillPhoto.jsx';
import CostForm from '../components/CostForm.jsx';
import { Lines, Loading, Note, Owed, PageHead } from '../components/ui.jsx';
import { BLANK_COSTS, costErrors, estimate, EXAMPLE_COSTS, money } from '../lib/policy.js';
import { useLoad } from '../lib/store.jsx';

export default function Estimate() {
  const { data: pol, error, reload } = useLoad('/policy');
  const [costs, setCosts] = useState(EXAMPLE_COSTS), [round, setRound] = useState(0);
  if (!pol) return <Loading error={error} retry={reload} />;
  const errors = costErrors(costs), bad = Object.keys(errors).length > 0, r = estimate(costs, pol.left);
  const fill = c => { setCosts(c); setRound(round + 1); };
  return <><PageHead title="Read my bill" sub="An example is filled in. Change any number, before or after your hospital stay." />
    <div className="two even">
      <section className="stack" aria-label="Costs"><BillPhoto onCosts={fill} /><CostForm key={round} value={costs} onChange={setCosts} errors={errors} />
        <div className="row flow"><button className="btn line" onClick={() => fill(BLANK_COSTS)}>Clear all</button><button className="btn line" onClick={() => fill(EXAMPLE_COSTS)}>Use the example</button></div></section>
      <section className="sheet bill narrow stack" aria-label="Your share">
        {bad ? <><h2>Your share</h2><p className="muted">Fill in the marked field to see it.</p></> : <><div aria-live="polite"><Owed plan={r.insurer} you={r.you} /></div>
          {r.over > 0 && <Note tone="warn" icon="alert">{money(r.over)} is above the {money(pol.left)} left in your cover this year.</Note>}<Lines lines={r.lines} /></>}
        <p className="muted small">Worked out by the rules of a sample policy. It is not a decision by an insurer. Ask for pre-authorisation before a planned stay (clause 4.1).</p></section>
    </div></>;
}
