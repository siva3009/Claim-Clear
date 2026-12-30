import { Link } from 'react-router-dom';
import { ClaimList, Loading, PageHead } from '../components/ui.jsx';
import { useLoad } from '../lib/store.jsx';

export default function Claims() {
  const { data, error, reload } = useLoad('/claims');
  if (!data) return <Loading error={error} retry={reload} />;
  const group = (title, list) => list.length > 0 && <section className="stack tight" style={{ gap: 12 }}><h2>{title}</h2><ClaimList claims={list} /></section>;
  return <><PageHead title="My claims"><Link className="btn" to="/app/claims/new">Send a claim</Link></PageHead>
    {group('In progress', data.filter(c => c.stage < 4))}{group('Finished', data.filter(c => c.stage === 4))}</>;
}
