import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, ClipboardList, CloudUpload, FileText, Lightbulb, LoaderCircle, PenLine, Plus, X } from 'lucide-react';
import art from '../assets/submit.svg';
import { CardHead, Countdown, day, Field, iso, Foot, Loading, Note, Page, PlanAndYou } from '../components/ui.jsx';
import { DOCS, isDemo, request } from '../lib/api.js';
import { billToCosts, compact, shrink } from '../lib/ai.js';
import { readText } from '../lib/billText.js';
import { BLANK_COSTS, costErrors, estimate, EXAMPLE_COSTS, LIMITS, money } from '../lib/policy.js';
import { useLoad } from '../lib/store.jsx';
import { Breakdown, Costs, digits, grouped } from './Estimate.jsx';

const STEPS = ['Upload bill', 'Check details', 'Confirm'], ACCEPT = 'application/pdf,image/jpeg,image/png';
const SERVICES = { 'Appendix surgery': {}, 'Cataract surgery, 1 eye': { kind: 'cataract', eyes: 1 }, 'Cataract surgery, 2 eyes': { kind: 'cataract', eyes: 2 }, 'Knee surgery': {}, 'Other surgery': {}, 'Dental treatment': { kind: 'dental' } };
const BLANK = { treatment: '', hospital: '', admitted: '', discharged: '', costs: BLANK_COSTS };
const wrong = f => !ACCEPT.includes(f.type) || !f.type ? 'Choose a PDF, JPG or PNG file.' : !f.size || f.size > 10485760 ? 'This file is empty or over 10 MB. Choose another.' : f.type === 'application/pdf' && f.size > 4194304 ? 'This PDF is over 4 MB. Choose a smaller one, or a photo.' : '';
const UNREADABLE = 'We could not read this bill. Try a clearer photo with all four corners showing, or type the details yourself.';

// AI reads the bill when it is connected. If not, the bill is read inside this browser.
async function readBill(file) {
  if (import.meta.env.MODE === 'single') throw new Error('Reading bills does not work in this preview. Try the sample bill, or type the details yourself.');
  const { openBill, scan } = await import('../lib/readBill.js'), { canvas, text } = await openBill(file);
  try { return { ...(await request('POST', '/bill-read', { image: shrink(canvas) })), by: 'ai' }; } catch { /* read it here instead */ }
  let r = text ? readText(text) : { items: [] };
  if (!r.items.length) r = readText(await scan(canvas));
  return { ...billToCosts(r), by: 'device' };
}
const guess = r => { const t = r.words; return r.costs.kind === 'cataract' ? `Cataract surgery, ${r.costs.eyes === 2 ? '2 eyes' : '1 eye'}` : r.costs.kind === 'dental' ? 'Dental treatment' : /appendi/i.test(t) ? 'Appendix surgery' : /knee/i.test(t) ? 'Knee surgery' : ''; };

export default function NewClaim() {
  const { data: pol, error, reload } = useLoad('/policy'), old = useLoad('/draft').data, top = useRef(), saving = useRef(), [params, setParams] = useSearchParams();
  const [f, setF] = useState(BLANK), [docs, setDocs] = useState({}), [read, setRead] = useState(null), [step, setStep] = useState(0), [err, setErr] = useState({}), [busy, setBusy] = useState(false), [sure, setSure] = useState(false), [drag, setDrag] = useState(false), [done, setDone] = useState(null);
  // Keeps an unfinished claim, so the days left also show on Home. Papers are not kept until the claim is sent.
  useEffect(() => { if (!step || done || busy || !(f.hospital || f.treatment || f.discharged)) return; const t = setTimeout(() => { saving.current = request('PUT', '/draft', f).catch(() => {}); }, 500); return () => clearTimeout(t); }, [f, step, done, busy]);
  const resume = () => { setRead({ by: 'draft' }); setF({ ...BLANK, ...old, costs: { ...BLANK_COSTS, ...old.costs } }); setStep(1); };
  useEffect(() => { if (old && !step && params.has('draft')) { resume(); setParams({}, { replace: true }); } }, [old]);
  if (!pol) return <Loading error={error} retry={reload} />;
  const go = n => { setStep(n); setErr({}); setSure(false); window.scrollTo(0, 0); requestAnimationFrame(() => top.current?.focus({ preventScroll: true })); };
  const show = x => { setErr(x); setTimeout(() => document.querySelector('[aria-invalid=true]')?.focus()); };
  const today = iso();
  const missing = DOCS.filter(d => !docs[d]), r = estimate(f.costs, pol.left);
  const bind = k => ({ value: f[k], error: err[k], onChange: e => { setF({ ...f, [k]: e.target.value }); setErr({ ...err, [k]: '' }); } });
  const attach = (d, file) => { const bad = wrong(file); if (bad) return setErr({ form: bad }); setDocs({ ...docs, [d]: { name: file.name, blob: file } }); setErr({}); };
  const load = async file => { if (!file || busy) return; const bad = wrong(file); if (bad) return setErr({ form: bad }); setErr({}); setBusy(true);
    try { const x = await readBill(file); setRead(x); setF({ hospital: x.hospital, admitted: x.admitted, discharged: x.discharged, treatment: guess(x), costs: x.costs }); setDocs({ 'Final bill': { name: file.name, blob: file } }); go(1); }
    catch (e) { setErr({ form: e.message.includes('this preview') ? e.message : UNREADABLE }); } setBusy(false); };
  const sample = () => { setRead({ by: 'sample' }); setF({ treatment: 'Appendix surgery', hospital: 'Sample City Hospital', admitted: iso(8), discharged: iso(5), costs: EXAMPLE_COSTS }); setDocs({ 'Final bill': { name: 'sample-bill.pdf' } }); go(1); };
  const check = () => { const x = costErrors(f.costs);
    if (!f.hospital.trim()) x.hospital = 'Enter the hospital'; if (!f.treatment) x.treatment = 'Choose the treatment';
    if (!f.admitted) x.admitted = 'Choose the date'; else if (f.admitted > today) x.admitted = 'This date is in the future';
    if (!f.discharged) x.discharged = 'Choose the date'; else if (f.discharged > today) x.discharged = 'This date is in the future'; else if (f.admitted && f.discharged < f.admitted) x.discharged = 'This is before the treatment date';
    Object.keys(x).length ? show(x) : go(2); };
  const send = async () => {
    if (missing.length) return setErr({ form: `Missing documents: ${missing.join(', ')}. Add them before you submit.` });
    if (!sure) return setErr({ form: 'Tick the box to confirm the details match your bill.' });
    setBusy(true); try { await saving.current; const papers = { ...docs };
      // Saves each paper first, then the claim. A second try does not send a saved paper again.
      for (const d of DOCS) if (papers[d].blob && !papers[d].id) { const file = await compact(papers[d].blob); papers[d] = { ...papers[d], name: file.name, id: (await request('POST', '/files', file)).id }; setDocs({ ...papers }); }
      setDone(await request('POST', '/claims', { ...f, hospital: f.hospital.trim(), documents: DOCS.map(name => ({ name, file: papers[name].name, id: papers[name].id })) })); window.scrollTo(0, 0); } catch (e) { setErr({ form: e.message }); } setBusy(false); };

  if (done) return <div className="mx-auto max-w-2xl px-5 py-12 text-center"><section className="card"><span className="mx-auto grid size-20 place-items-center rounded-full bg-oksoft text-ok"><Check size={44} /></span><h1 role="status" className="mt-5 text-4xl font-semibold tracking-tight">Claim submitted</h1>
    <p className="mt-4 text-lg">Claim <strong>{done.id}</strong> for {money(done.billed)} is now in review.</p><p className="mt-2 text-muted">This is a sample claim{isDemo ? ', kept in this browser' : ''}. Nothing was sent to an insurer.</p>
    <div className="mt-8 flex flex-col items-center gap-3"><Link className="btn" to={`/app/claims/${done.id}`}>Track my claim <ArrowRight size={20} /></Link><Link className="textlink" to="/app">Back to home</Link></div></section></div>;

  const papers = <ul className="mt-3 divide-y divide-rule">{DOCS.map(d => <li key={d} className="flex flex-wrap items-center gap-2 py-4"><FileText className="text-link" size={21} /><div className="min-w-0 flex-1"><p className="text-[1.0625rem] font-medium">{d}</p>{docs[d] && <p className="truncate text-sm text-muted">{docs[d].name}</p>}</div>
    <span className={`rounded-full px-3 py-1 text-sm font-semibold ${docs[d] ? 'bg-oksoft text-ok' : 'bg-warnsoft text-warn'}`}>{docs[d] ? 'Added' : 'Missing'}</span>
    {step === 2 && (docs[d] ? <button aria-label={`Remove ${d}`} className="p-3 text-muted" onClick={() => setDocs({ ...docs, [d]: '' })}><X size={18} /></button> : <label className="flex min-h-11 cursor-pointer items-center gap-1 rounded-full bg-ground px-3 font-semibold text-link focus-within:outline-3"><Plus size={17} />Add<input type="file" className="sr-only" style={{ position: 'absolute', width: 1, height: 1, minHeight: 0 }} accept={ACCEPT} aria-label={`Add ${d}`} onChange={e => { if (e.target.files[0]) attach(d, e.target.files[0]); e.target.value = ''; }} /></label>)}</li>)}</ul>;

  return <Page title="Submit a claim" sub={`Send your claim within ${LIMITS.claimDays} days of leaving hospital (clause 4.3).`} back={['/app', 'Back to home']} art={art}>
    <div className="grid items-start gap-6 lg:grid-cols-[1.65fr_1fr]"><section ref={top} tabIndex={-1} aria-label={STEPS[step]} className="card">
      <ol className="mb-6 flex items-start justify-between border-b border-rule pb-6 sm:items-center">{STEPS.map((s, i) => <li key={s} aria-current={i === step ? 'step' : undefined} className={`relative flex items-center last:flex-none not-last:flex-1 ${i <= step ? 'text-link' : 'text-muted'}`}><span className="flex flex-col items-center gap-2 text-sm font-medium sm:flex-row sm:text-lg"><span className={`grid size-8 place-items-center rounded-full font-semibold sm:size-9 ${i <= step ? 'bg-primary text-white' : 'bg-ground'}`}>{i < step ? <Check size={18} /> : i + 1}</span>{s}</span>{i < 2 && <span className={`mx-1 mb-7 h-0.5 flex-1 sm:mx-4 sm:mb-0 ${i < step ? 'bg-primary' : 'bg-rule'}`} />}</li>)}</ol>
      <h2 className="text-[1.625rem] font-semibold tracking-tight">{['Upload your bill', 'Check your details', 'Add documents and confirm'][step]}</h2>
      {step > 0 && <div className="mt-4 empty:hidden" role="status"><Countdown discharged={f.discharged} /></div>}

      {step === 0 && <><p className="mt-1 text-[1.0625rem] text-muted">We read the amounts so you do not have to type them all.</p>
        <label onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); setDrag(false); load(e.dataTransfer.files[0]); }} className={`relative mt-5 flex w-full cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-field px-3 py-7 focus-within:outline-3 hover:bg-soft ${drag ? 'bg-soft' : 'bg-tint'}`}>
          <span className="grid size-16 place-items-center rounded-full bg-soft text-link">{busy ? <LoaderCircle className="animate-spin" /> : <CloudUpload size={34} />}</span>
          <strong role="status" className="mt-3 text-xl font-semibold">{busy ? 'Reading your bill' : <><span className="hidden sm:inline">Drag and drop your bill here</span><span className="sm:hidden">Select a bill or photo</span></>}</strong><span className="mt-1 text-muted">{busy ? 'This can take up to a minute.' : 'PDF up to 4 MB, JPG or PNG up to 10 MB'}</span>{!busy && <span className="btn mt-5">Choose file</span>}
          <input type="file" aria-label="Choose your bill" accept={ACCEPT} disabled={busy} style={{ position: 'absolute', width: 1, height: 1, minHeight: 0, opacity: 0 }} onChange={e => { load(e.target.files[0]); e.target.value = ''; }} /></label>
        <div className="mt-3 flex flex-wrap justify-center gap-x-8">{old && <button className="textlink" onClick={resume}><ArrowRight size={19} />Continue my unfinished claim</button>}<button className="textlink" onClick={sample}><FileText size={19} />Try a sample bill</button><button className="textlink" onClick={() => { setRead(null); go(1); }}><PenLine size={19} />Type the details myself</button></div></>}

      {step === 1 && <><div className="mt-4">{read?.by === 'ai' || read?.by === 'device' ? <Note tone={read.mismatch ? 'warn' : ''}>{read.mismatch ? `The lines add up to ${money(read.sum)} but the bill says ${money(read.total)}. ` : read.by === 'ai' ? 'Bill read by AI. ' : 'Bill read on this device. '}Check every amount against your bill.</Note> : <p className="text-muted">{read?.by === 'draft' ? 'These are the details you saved. Add your papers in the next step.' : read ? 'These come from the sample bill. You can change anything.' : 'Copy these from your final bill.'}</p>}</div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2"><Field label="Hospital" className="sm:col-span-2" {...bind('hospital')} />
          <div className="sm:col-span-2"><label htmlFor="treat" className="text-lg font-medium">Treatment</label><select id="treat" value={f.treatment} aria-invalid={!!err.treatment} onChange={e => { setF({ ...f, treatment: e.target.value, costs: { ...f.costs, kind: 'surgery', eyes: 1, ...SERVICES[e.target.value] } }); setErr({ ...err, treatment: '' }); }}><option value="">Choose a treatment</option>{Object.keys(SERVICES).map(s => <option key={s}>{s}</option>)}</select>{err.treatment && <span className="font-semibold text-bad">{err.treatment}</span>}</div>
          <Field label="Date of treatment" type="date" max={today} {...bind('admitted')} /><Field label="Date you left hospital" type="date" max={today} {...bind('discharged')} /></div>
        <h3 className="mt-6 border-t border-rule pt-5 text-xl font-semibold">Amounts on the bill</h3>
        <Costs value={f.costs} errors={err} onChange={costs => { setF({ ...f, costs }); setErr({}); }} />
        {f.costs.others.length > 0 && <div className="mt-5"><b className="font-semibold">Other items</b><p className="text-muted">The sample policy does not mention these, so they count as yours to pay.</p>{f.costs.others.map((o, i) => { const put = others => setF({ ...f, costs: { ...f.costs, others } }); return <div key={i} className="mt-2 flex items-end gap-3"><Field label={o.name} rupee inputMode="numeric" className="flex-1" value={grouped(o.amount)} onChange={e => put(f.costs.others.map((x, n) => n === i ? { ...x, amount: digits(e.target.value) } : x))} /><button className="p-4 text-muted" aria-label={`Remove ${o.name}`} onClick={() => put(f.costs.others.filter((_, n) => n !== i))}><X size={20} /></button></div>; })}</div>}
        <p className="mt-5 flex justify-between border-t border-rule pt-4 text-xl font-semibold">Total bill <span>{money(r.billed)}</span></p></>}

      {step === 2 && <><p className="mt-2 text-muted">Add each paper as a PDF, JPG or PNG. {isDemo ? 'Only the file names are kept, in this browser.' : 'They are saved with your claim, and only your account can open them.'}</p>{papers}
        {missing.length > 0 && <button className="textlink" onClick={() => { setDocs(Object.fromEntries(DOCS.map(d => [d, docs[d] || { name: `sample-${d.toLowerCase().replace(/ /g, '-')}.pdf` }]))); setErr({}); }}>Use sample documents</button>}
        <div className="my-6 border-y border-rule py-5"><p className="mb-3 flex justify-between text-lg font-semibold">Estimated split <span>{money(r.billed)}</span></p><PlanAndYou plan={r.insurer} you={r.you} />{r.over > 0 && <div className="mt-4"><Note tone="warn">{money(r.over)} is above the {money(pol.left)} left in your cover this year, so you pay it.</Note></div>}
          <details className="mt-3"><summary className="cursor-pointer py-2 font-medium text-link">See each line and its clause</summary><Breakdown r={r} /></details></div>
        <label className="flex items-start gap-3 text-lg"><input type="checkbox" className="mt-1 size-5 shrink-0 accent-primary" checked={sure} onChange={e => { setSure(e.target.checked); setErr({}); }} />These details match my bill.</label></>}

      {err.form && <div className="mt-4"><Note tone="bad" role="alert">{err.form}</Note></div>}
      {step > 0 && <div className="mt-6 flex flex-wrap items-center justify-between gap-3"><button className="textlink" onClick={() => go(step - 1)}><ArrowLeft size={18} />Back</button><button className="btn" disabled={busy} onClick={step === 1 ? check : send}>{step === 1 ? 'Continue' : busy ? 'Submitting' : 'Submit claim'} <ArrowRight size={19} /></button></div>}
    </section>
    <aside className="card"><CardHead icon={ClipboardList}>{step === 2 ? 'Claim summary' : 'Documents needed'}</CardHead>
      {step === 2 ? <><dl className="my-4 divide-y divide-rule">{[['Hospital', f.hospital], ['Treatment', f.treatment], ['Date of treatment', day(f.admitted)], ['Left hospital', day(f.discharged)], ['Total bill', money(r.billed)]].map(([k, v]) => <div key={k} className="flex flex-wrap justify-between gap-x-3 py-3 text-[1.0625rem]"><dt className="text-muted">{k}</dt><dd className="font-medium [overflow-wrap:anywhere]">{v}</dd></div>)}</dl><button className="textlink" onClick={() => go(1)}>Edit details</button></>
        : <><p className="mt-4 text-[1.0625rem] text-muted">Start with the final bill. Add the others in step 3.</p>{papers}<div className="mt-4 flex gap-3 rounded-2xl bg-tint p-4"><Lightbulb className="text-link" size={22} /><div><h3 className="text-lg font-semibold">Taking a photo?</h3><p className="mt-1 leading-snug text-muted">Use good light and keep all four corners of the bill in the picture.</p></div></div></>}</aside></div>
    <Foot>This is a demo. Use made-up bills only. When AI is connected, the bill goes to Google Gemini to be read. Nothing goes to an insurer.</Foot></Page>;
}
