import { Link } from 'react-router-dom';
import { PageHead } from '../components/ui.jsx';
export default function NotFound() {
  return <main className="page"><PageHead title="We could not find that page" sub="The address may be old or typed wrong." /><div><Link className="btn" to="/">Go to the home page</Link></div></main>;
}
