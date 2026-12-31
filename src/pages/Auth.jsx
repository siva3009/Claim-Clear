import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Brand, Field, Note } from '../components/ui.jsx';
import { isDemo } from '../lib/api.js';
import { useStore } from '../lib/store.jsx';

export default function Auth({ isNew }) {
  const { user, signIn } = useStore(), { state } = useLocation();
  const [f, setF] = useState({ name: '', email: '', password: '' }), [err, setErr] = useState({}), [busy, setBusy] = useState(false);
  useEffect(() => { document.title = (isNew ? 'Create account' : 'Sign in') + ' · ClaimClear'; }, [isNew]);
  if (user) return <Navigate to={state?.from || '/app'} replace />;
  const bind = k => ({ name: k, value: f[k], error: err[k], onChange: e => { setF({ ...f, [k]: e.target.value }); setErr({ ...err, [k]: '' }); } });
  const enter = async body => { setBusy(true); try { await signIn(body); } catch (e) { setErr({ form: e.message }); setBusy(false); } };
  const submit = e => { e.preventDefault(); const x = {};
    if (isNew && !f.name.trim()) x.name = 'Enter your name';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) x.email = 'Enter an email like name@example.com';
    if (!isDemo && f.password.length < 8) x.password = 'Use at least 8 characters';
    setErr(x); if (!Object.keys(x).length) enter({ name: f.name.trim(), email: f.email, isNew: !!isNew, ...(isDemo ? {} : { password: f.password }) }); };
  return <main className="grid min-h-screen place-items-center px-4 py-8"><div className="w-full max-w-md"><Brand to="/" /><form className="card mt-5 grid gap-5" onSubmit={submit} noValidate><h1 className="text-[2.125rem] leading-tight font-semibold tracking-tight">{isNew ? 'Create your account' : 'Sign in'}</h1>
      {<><button type="button" className="btn" disabled={busy} onClick={() => enter({ sample: true, name: 'Asha Kumar', email: 'asha@example.com' })}>Use the sample account</button><p className="text-center text-muted">or use your own account</p></>}
      {err.form && <Note tone="bad">{err.form}</Note>}
      {isNew && <Field label="Your name" autoComplete="name" {...bind('name')} />}
      <Field label="Email" type="email" autoComplete="email" {...bind('email')} />
      {!isDemo && <Field label="Password" type="password" autoComplete={isNew ? 'new-password' : 'current-password'} {...bind('password')} />}
      <button className="btn quiet" disabled={busy}>{isNew ? 'Create account' : 'Sign in'}</button>
      {isDemo && <Note>This copy has no database, so there is no password. Your name and email stay in this browser.</Note>}
      <p>{isNew ? 'Already have an account? ' : 'New here? '}<Link className="font-semibold text-link underline" to={isNew ? '/sign-in' : '/sign-up'} state={state}>{isNew ? 'Sign in' : 'Create an account'}</Link></p>
    </form><p className="mt-4 text-center text-muted">Sample data only. Not connected to any insurer.</p></div></main>;
}
