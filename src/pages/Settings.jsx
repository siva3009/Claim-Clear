import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Field, Page } from '../components/ui.jsx';
import { request } from '../lib/api.js';
import { useStore } from '../lib/store.jsx';

export default function Settings() {
  const { user, prefs, setPref, rename, signOut, setToast } = useStore(), nav = useNavigate(), [name, setName] = useState(user.name), [sure, setSure] = useState(false);
  const Toggle = ({ k, title, sub }) => <div className="flex items-center justify-between gap-4 border-t border-rule py-4"><div><b id={'s-' + k} className="text-lg font-semibold">{title}</b><p className="text-muted">{sub}</p></div><button className="switch" role="switch" aria-checked={prefs[k]} aria-labelledby={'s-' + k} onClick={() => setPref(k, !prefs[k])} /></div>;
  const Choice = ({ k, title, options }) => <><p className="mt-5 mb-2 text-lg font-semibold" id={k}>{title}</p><div role="group" aria-labelledby={k} className="mb-5 flex gap-1 rounded-full bg-tint p-1">{options.map(([v, l]) => <button key={v} lang={v === 'ta' ? v : undefined} aria-pressed={prefs[k] === v} onClick={() => setPref(k, v)} className="min-h-11 flex-1 rounded-full px-2 font-medium text-muted hover:text-link aria-pressed:bg-primary aria-pressed:text-white">{l}</button>)}</div></>;
  const h = 'text-[1.5625rem] font-semibold tracking-tight';
  return <Page title="Settings" back={['/app', 'Back to home']}><div className="grid items-start gap-6 lg:grid-cols-2">
    <section className="card"><h2 className={h}>Reading and display</h2>{Choice({ k: 'theme', title: 'Colours', options: [['light', 'Light'], ['dark', 'Dark'], ['system', 'Same as device']] })}{Choice({ k: 'lang', title: 'Language for My cover', options: [['en', 'English'], ['ta', 'தமிழ்']] })}
      {Toggle({ k: 'large', title: 'Large text', sub: 'Makes all text and spacing bigger' })}{Toggle({ k: 'contrast', title: 'High contrast', sub: 'Darker text and stronger lines' })}</section>
    <div className="grid gap-6"><form className="card grid gap-5" onSubmit={async e => { e.preventDefault(); if (name.trim()) { await rename(name.trim()); setToast('Name saved'); } }}><h2 className={h}>Your account</h2><Field label="Your name" value={name} error={name.trim() ? '' : 'Enter your name'} onChange={e => setName(e.target.value)} /><p className="text-muted">{user.email}</p><div className="flex flex-wrap gap-3"><button className="btn">Save name</button><button type="button" className="btn quiet" onClick={async () => { nav('/'); await signOut(); }}>Sign out</button></div></form>
      {<section className="card grid justify-items-start gap-4"><h2 className={h}>Sample data</h2><p className="text-muted">Removes the claims, papers, letters and questions you added. Do this between test users.</p>{sure ? <div className="flex flex-wrap gap-3"><button className="btn" onClick={async () => { await request('POST', '/reset'); setSure(false); setToast('Sample data reset'); }}>Yes, reset it</button><button className="btn quiet" onClick={() => setSure(false)}>Keep it</button></div> : <button className="btn quiet" onClick={() => setSure(true)}>Reset sample data</button>}</section>}</div></div></Page>;
}
