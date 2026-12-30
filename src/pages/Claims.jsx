import { Link } from 'react-router-dom';
import { day, Loading, Mark, PageHead, Tag } from '../components/ui.jsx';
import { STAGES } from '../lib/api.js';
import { money } from '../lib/policy.js';
import { useLoad } from '../lib/store.jsx';

export default function Claims() {
  const { data, error, reload } = useLoad('/claims');
  if (!data) return <Loading error={error} retry={reload} />;
  const group = (title, list) => list.length > 0 && <section className="stack tight" style={{ gap: 12 }}><h2>{title}</h2><ul className="sheet claims">{list.map(c => <li key={c.id}><Link to={`/app/claims/${c.id}`}><span><h3>{c.treatment}</h3><span className="muted small">{c.id}, sent {day(c.submitted)}</span></span><span className="st"><Tag tone={c.stage > 2 ? 'ok' : ''}>{STAGES[c.stage]}</Tag></span><span className="num">{c.you ? <>You pay <Mark>{money(c.you)}</Mark></> : 'Paid in full'}</span></Link></li>)}</ul></section>;
  return <><PageHead title="My claims"><Link className="btn" to="/app/claims/new">Send a claim</Link></PageHead>
    {group('In progress', data.filter(c => c.stage < 4))}{group('Finished', data.filter(c => c.stage === 4))}</>;
}
