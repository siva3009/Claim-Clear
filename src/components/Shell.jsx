import { Link, NavLink } from 'react-router-dom';
import Icon, { Logo } from './Icon.jsx';

const NAV = [['/app', 'Home', 'Home'], ['/app/cover', 'Is it covered?', 'Cover'], ['/app/estimate', 'Read my bill', 'Bill'], ['/app/claims', 'My claims', 'Claims']];
export default function Shell({ children }) {
  return <>
    <a className="skip" href="#main" onClick={e => { e.preventDefault(); document.getElementById('main').focus(); }}>Skip to content</a>
    <header className="bar"><div className="wrap"><Link className="brand" to="/app"><Logo />ClaimClear</Link>
      <nav aria-label="Main">{NAV.map(([to, label]) => <NavLink key={to} to={to} end={to === '/app'}>{label}</NavLink>)}</nav>
      <NavLink className="end" to="/app/settings" style={{ gap: 8 }}><Icon name="gear" />Settings</NavLink></div></header>
    <main id="main" className="wrap page" tabIndex={-1}>{children}</main>
    <nav className="thumb" aria-label="Main">{NAV.map(([to, , short]) => <NavLink key={to} to={to} end={to === '/app'}>{short}</NavLink>)}</nav>
  </>;
}
