import { Link } from 'react-router-dom';
import { Page } from '../components/ui.jsx';
export default function NotFound() {
  return <main><Page title="We could not find that page" sub="The address may be old or typed wrong."><Link className="btn" to="/">Go to the home page</Link></Page></main>;
}
