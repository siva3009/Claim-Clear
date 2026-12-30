import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { Field, PageHead } from '../components/ui.jsx';
import { isDemo, request } from '../lib/api.js';
import { useStore } from '../lib/store.jsx';

export default function Settings() {
  const { user, prefs, setPref, rename, signOut, setToast } = useStore(), nav = useNavigate(), [name, setName] = useState(user.name), [sure, setSure] = useState(false);
  const Toggle = ({ k, title, sub }) => <div className="setting"><div><b id={'s-' + k}>{title}</b><p className="muted small">{sub}</p></div><button className="switch" role="switch" aria-checked={prefs[k]} aria-labelledby={'s-' + k} onClick={() => setPref(k, !prefs[k])} /></div>;
  return <><PageHead title="Settings" />
    <div className="two even">
      <section className="sheet"><h2>Reading and display</h2>
        <div className="setting"><b>Colours</b><div className="picks">{[['light', 'Light'], ['dark', 'Dark'], ['system', 'Same as device']].map(([k, l]) => <button key={k} className="pick" aria-pressed={prefs.theme === k} onClick={() => setPref('theme', k)}>{l}</button>)}</div></div>
        {Toggle({ k: 'large', title: 'Large text', sub: 'Makes all text and spacing bigger' })}{Toggle({ k: 'contrast', title: 'High contrast', sub: 'Darker text and stronger lines' })}</section>
      <div className="stack">
        <form className="sheet stack" onSubmit={async e => { e.preventDefault(); if (name.trim()) { await rename(name.trim()); setToast('Name saved'); } }}><h2>Your account</h2><Field label="Your name" value={name} error={name.trim() ? '' : 'Enter your name'} onChange={e => setName(e.target.value)} /><p className="muted">{user.email}</p><div className="row flow"><button className="btn">Save name</button><button type="button" className="btn line" onClick={async () => { nav('/'); await signOut(); }}><Icon name="exit" size={20} />Sign out</button></div></form>
        {isDemo && <section className="sheet stack"><h2>Sample data</h2><p className="muted">Removes the claims, letters and questions you added in this browser.</p>{sure ? <div className="row flow"><button className="btn" onClick={async () => { await request('POST', '/reset'); setSure(false); setToast('Sample data reset'); }}>Yes, reset it</button><button className="btn line" onClick={() => setSure(false)}>Keep it</button></div> : <button className="btn line" onClick={() => setSure(true)}>Reset sample data</button>}</section>}
      </div></div></>;
}
