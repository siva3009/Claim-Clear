import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AskLine from '../components/AskLine.jsx';
import Icon from '../components/Icon.jsx';
import { Loading, Meter, Owed, PageHead, Split } from '../components/ui.jsx';
import { money } from '../lib/policy.js';
import { useLoad, useStore } from '../lib/store.jsx';

const Do = ({ to, title, sub }) => <Link to={to}><b>{title}</b><span>{sub}</span><Icon name="next" /></Link>;
export default function Dashboard() {
  const { user } = useStore(), nav = useNavigate(), p = useLoad('/policy'), c = useLoad('/claims'), [q, setQ] = useState('');
  if (!p.data || !c.data) return <Loading error={p.error || c.error} retry={() => { p.reload(); c.reload(); }} />;
  const claim = c.data.find(x => x.stage < 4), latest = claim || c.data[0], pol = p.data;
  return <>
    <PageHead title={`Hello, ${user.name.split(' ')[0]}`} />
    <AskLine value={q} onChange={setQ} onAsk={() => nav('/app/cover?q=' + encodeURIComponent(q.trim()))} />
    <div className="two">
      <section className="sheet bill stack">{claim ? <><div><h2>{claim.treatment}</h2><p className="muted">Claim {claim.id}, bill of {money(claim.billed)}</p></div><Owed plan={claim.insurer} you={claim.you} /><Meter stage={claim.stage} />
        <div className="row flow actions"><Link className="btn" to={`/app/claims/${claim.id}`}>See why I pay this</Link></div></> : <><h2>No open claims</h2><p className="muted">When you send a claim, you can follow it here.</p></>}</section>
      <div className="stack">
        <nav className="sheet does" aria-label="Things you can do">
          <Do to="/app/claims/new" title="Send a claim" sub="Within 30 days of leaving hospital" />
          <Do to="/app/estimate" title="Read my bill" sub="See your share of each line" />
          <Do to={`/app/claims/${latest.id}/letter`} title="Write to the insurer" sub="Ask why an amount was not paid" /></nav>
        <section className="sheet stack tight"><div className="row between base flow"><h3>Cover left this year</h3><b className="num">{money(pol.left)}</b></div><Split plan={pol.left} you={0} /><p className="muted small">{money(pol.used)} of {money(pol.sum)} is set aside for claims. Ends 31 March 2027.</p></section>
      </div></div></>;
}
