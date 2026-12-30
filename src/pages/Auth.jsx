import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Logo } from '../components/Icon.jsx';
import { Field, Note, PageHead } from '../components/ui.jsx';
import { isDemo } from '../lib/api.js';
import { useStore } from '../lib/store.jsx';

export default function Auth({ isNew }) {
  const { user, signIn } = useStore(), { state } = useLocation();
  const [f, setF] = useState({ name: '', email: '', password: '' }), [err, setErr] = useState({}), [busy, setBusy] = useState(false);
  if (user) return <Navigate to={state?.from || '/app'} replace />;
  const bind = k => ({ name: k, value: f[k], error: err[k], onChange: e => { setF({ ...f, [k]: e.target.value }); setErr({ ...err, [k]: '' }); } });
  const enter = async body => { setBusy(true); try { await signIn(body); } catch (e) { setErr({ form: e.message }); setBusy(false); } };
  const submit = e => { e.preventDefault(); const x = {};
    if (isNew && !f.name.trim()) x.name = 'Enter your name';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) x.email = 'Enter an email like name@example.com';
    if (!isDemo && f.password.length < 8) x.password = 'Use at least 8 characters';
    setErr(x); if (!Object.keys(x).length) enter({ name: f.name.trim(), email: f.email, isNew: !!isNew, ...(isDemo ? {} : { password: f.password }) }); };
  return <main className="auth yellow"><div className="stack"><Link className="brand" to="/"><Logo />ClaimClear</Link><div className="sheet bill paper"><form className="stack" onSubmit={submit} noValidate><PageHead title={isNew ? 'Create your account' : 'Sign in'} />
      {err.form && <Note tone="bad" icon="alert">{err.form}</Note>}
      {isNew && <Field label="Your name" autoComplete="name" {...bind('name')} />}
      <Field label="Email" type="email" autoComplete="email" {...bind('email')} />
      {!isDemo && <Field label="Password" type="password" autoComplete={isNew ? 'new-password' : 'current-password'} {...bind('password')} />}
      <button className="btn" disabled={busy}>{isNew ? 'Create account' : 'Sign in'}</button>
      {isDemo && <><button type="button" className="btn line" disabled={busy} onClick={() => enter({ name: 'Asha Kumar', email: 'asha@example.com' })}>Use the sample account</button><Note>This version has no server yet, so there is no password. Your name and email stay in this browser.</Note></>}
      <p>{isNew ? 'Already have an account? ' : 'New here? '}<Link to={isNew ? '/sign-in' : '/sign-up'} state={state}>{isNew ? 'Sign in' : 'Create an account'}</Link></p>
    </form></div><p className="small">Sample data only. Not connected to any insurer.</p></div></main>;
}
