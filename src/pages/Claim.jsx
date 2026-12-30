import { Link, useParams } from 'react-router-dom';
import { day, Lines, Loading, Note, Owed, PageHead, Stages } from '../components/ui.jsx';
import { isDemo, request } from '../lib/api.js';
import { useLoad } from '../lib/store.jsx';

export default function Claim() {
  const { id } = useParams(), { data: c, error, reload, set } = useLoad(`/claims/${id}`);
  if (!c) return <Loading error={error} retry={reload} />;
  return <><PageHead title={c.treatment} sub={`Claim ${c.id}, sent ${day(c.submitted)}`} back={['/app/claims', 'My claims']}><button className="btn line" onClick={() => window.print()}>Print</button></PageHead>
    <section className="sheet bill stack"><h2>{c.you ? 'Why some of it is not paid' : 'The plan paid all of it'}</h2><Owed plan={c.insurer} you={c.you} label={c.stage === 4 ? 'You paid' : 'You may need to pay'} /><Lines lines={c.lines} plan={c.insurer} you={c.you} />
      {c.lines.reduce((s, l) => s + l.paid, 0) > c.insurer && <Note tone="warn" icon="alert">The plan pays less than the lines add up to, because this claim used all the cover left this year.</Note>}
      {c.you > 0 && <div className="row flow no-print actions"><Link className="btn" to={`/app/claims/${id}/letter`}>Write to the insurer about this</Link></div>}</section>
    <div className="two even">
      <section className="sheet stack"><h2>Where the claim is</h2><Stages stage={c.stage} />{c.stage < 3 && <p>You do not need to do anything right now.</p>}
        {isDemo && c.stage < 4 && <div className="no-print"><button className="btn line" onClick={async () => set(await request('POST', `/claims/${id}/advance`))}>Show next stage (demo)</button></div>}</section>
      <section className="sheet stack"><h2>Papers sent</h2><dl className="facts"><div><dt>Hospital</dt><dd>{c.hospital}</dd></div><div><dt>Left hospital</dt><dd>{day(c.discharged)}</dd></div></dl>
        <ul>{c.documents.map(d => <li className="doc" key={d.name}><b>{d.name}</b><span className="muted small">{d.file}</span></li>)}</ul>
        {c.letters.map((l, i) => <details key={i}><summary>Letter saved {day(l.date)}</summary><p style={{ whiteSpace: 'pre-wrap' }}>{l.text}</p></details>)}</section>
    </div></>;
}
