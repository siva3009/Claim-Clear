import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BillPhoto from '../components/BillPhoto.jsx';
import CostForm from '../components/CostForm.jsx';
import { day, Field, Lines, Loading, Note, Owed, PageHead } from '../components/ui.jsx';
import { DOCS, request } from '../lib/api.js';
import { BLANK_COSTS, costErrors, estimate, EXAMPLE_COSTS, LIMITS, money } from '../lib/policy.js';
import { useLoad, useStore } from '../lib/store.jsx';

const STEPS = ['The stay', 'The bill', 'Papers and send'];
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const BLANK = { treatment: '', hospital: '', discharged: '', costs: BLANK_COSTS, documents: {} };
const DRAFT = 'claimclear-draft';
const saved = () => { try { const d = JSON.parse(localStorage.getItem(DRAFT)); return d ? { ...BLANK, ...d, costs: { ...BLANK_COSTS, ...d.costs } } : BLANK; } catch { return BLANK; } };

export default function NewClaim() {
  const nav = useNavigate(), { setToast } = useStore(), { data: pol, error, reload } = useLoad('/policy');
  const [f, setF] = useState(saved), [step, setStep] = useState(0), [err, setErr] = useState({}), [busy, setBusy] = useState(false), [round, setRound] = useState(0), top = useRef();
  useEffect(() => { try { localStorage.setItem(DRAFT, JSON.stringify(f)); } catch { /* storage blocked */ } }, [f]);
  if (!pol) return <Loading error={error} retry={reload} />;
  const go = n => { setStep(n); setErr({}); window.scrollTo(0, 0); top.current?.focus(); };
  const bind = k => ({ value: f[k], error: err[k], onChange: e => { setF({ ...f, [k]: e.target.value }); setErr({ ...err, [k]: '' }); } });
  const today = iso(new Date()), daysAgo = f.discharged ? Math.round((new Date(today) - new Date(f.discharged)) / 864e5) : 0;
  const late = daysAgo > LIMITS.claimDays, missing = DOCS.filter(d => !f.documents[d]), r = estimate(f.costs, pol.left);
  const show = x => { setErr(x); setTimeout(() => document.querySelector('[aria-invalid=true]')?.focus()); };
  const toBill = () => { const x = {};
    if (!f.treatment.trim()) x.treatment = 'Enter the treatment'; if (!f.hospital.trim()) x.hospital = 'Enter the hospital';
    if (!f.discharged) x.discharged = 'Choose the date'; else if (f.discharged > today) x.discharged = 'This date is in the future';
    Object.keys(x).length ? show(x) : go(1); };
  const toPapers = () => { const x = costErrors(f.costs); Object.keys(x).length ? show(x) : go(2); };
  const fill = costs => { setF({ ...f, costs }); setErr({}); setRound(round + 1); };
  const send = async () => { setBusy(true); try {
    const c = await request('POST', '/claims', { ...f, documents: DOCS.map(name => ({ name, file: f.documents[name] })) });
    setF(BLANK); try { localStorage.removeItem(DRAFT); } catch { /* storage blocked */ } setToast(`Claim ${c.id} saved`); nav(`/app/claims/${c.id}`, { replace: true });
  } catch (e) { setErr({ form: e.message }); setBusy(false); } };

  return <><PageHead title="Send a claim" sub="Three short steps. Your answers are kept in this browser until you send." />
    <ol className="steps">{STEPS.map((s, i) => <li key={s} className={i < step ? 'done' : i === step ? 'now' : ''} aria-current={i === step ? 'step' : undefined}><span>{i + 1}</span>{s}</li>)}</ol>
    <section ref={top} tabIndex={-1} aria-label={STEPS[step]} style={{ outline: 'none' }}>
      {step === 0 && <div className="stack" style={{ maxWidth: 560 }}>
        <Field label="What was the treatment?" placeholder="Appendix surgery" {...bind('treatment')} /><Field label="Which hospital?" {...bind('hospital')} />
        <Field label="When did you leave hospital?" type="date" max={today} {...bind('discharged')} hint={f.discharged && !late && f.discharged <= today ? `${LIMITS.claimDays - daysAgo} days left to send this claim` : `Claims must be sent within ${LIMITS.claimDays} days`} />
        {late && <Note tone="warn" icon="alert">This was {daysAgo} days ago. Clause 4.3 gives {LIMITS.claimDays} days, so the insurer may refuse it.</Note>}
        <div className="row flow actions"><button className="btn" onClick={toBill}>Next, the bill</button></div></div>}
      {step === 1 && <div className="two even"><div className="stack"><BillPhoto onCosts={fill} /><CostForm key={round} value={f.costs} errors={err} onChange={costs => { setF({ ...f, costs }); setErr({}); }} />
        <div className="row flow actions"><button className="btn" onClick={toPapers}>Next, the papers</button><button className="btn line" onClick={() => go(0)}>Back</button></div></div>
        <div className="sheet bill narrow stack">{r.billed > 0 ? <><Owed plan={r.insurer} you={r.you} /><Lines lines={r.lines} /></> : <><h2>Your share</h2><p className="muted">Fill in the costs from your final bill and your share shows here.</p><div><button className="btn line" onClick={() => fill(EXAMPLE_COSTS)}>Use the sample bill</button></div></>}</div></div>}
      {step === 2 && <div className="two even"><div className="stack"><h2>Add three papers</h2><ul className="sheet">{DOCS.map(d => <li className="doc" key={d}><div><b>{d}</b><br /><span className="muted small" style={{ overflowWrap: 'anywhere' }}>{f.documents[d] || 'Photo or PDF'}</span></div>
          {f.documents[d] ? <button className="btn line" aria-label={`Remove ${d}`} onClick={() => setF({ ...f, documents: { ...f.documents, [d]: '' } })}>Remove</button> : <label className="btn line">Choose file<input className="sr" type="file" accept="image/*,application/pdf" aria-label={`Choose file for ${d}`} onChange={e => { const x = e.target.files[0]; if (x) setF({ ...f, documents: { ...f.documents, [d]: x.name } }); }} /></label>}</li>)}</ul>
        {missing.length > 0 && <div><button className="btn line" onClick={() => setF({ ...f, documents: Object.fromEntries(DOCS.map(d => [d, f.documents[d] || d.toLowerCase().replace(/ /g, '-') + '-sample.pdf'])) })}>Use sample files</button></div>}
        <p className="muted small">Files are not uploaded in this version. Only their names are kept, in this browser.</p></div>
        <div className="sheet bill stack"><h2>Check and send</h2><dl className="facts"><div><dt>Treatment</dt><dd>{f.treatment}</dd></div><div><dt>Hospital</dt><dd>{f.hospital}</dd></div><div><dt>Left hospital</dt><dd>{day(f.discharged)}</dd></div><div><dt>Total bill</dt><dd className="num">{money(r.billed)}</dd></div></dl><Owed plan={r.insurer} you={r.you} />
          <div aria-live="polite">{missing.length > 0 ? <Note tone="warn" icon="alert">Still needed: {missing.map(m => m === 'ID proof' ? m : m.toLowerCase()).join(', ')}.</Note> : <Note tone="ok" icon="check">Everything is here.</Note>}</div>{err.form && <Note tone="bad" icon="alert">{err.form}</Note>}
          <div className="row flow actions"><button className="btn" disabled={busy || missing.length > 0} onClick={send}>Send claim</button><button className="btn line" onClick={() => go(1)}>Back</button></div>
          <p className="muted small">This is a demo. Nothing is sent to an insurer.</p></div></div>}
    </section></>;
}
