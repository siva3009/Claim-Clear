import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import AskLine from '../components/AskLine.jsx';
import { COVER, CoverTag, Note, PageHead } from '../components/ui.jsx';
import { request } from '../lib/api.js';
import { clause, CLAUSES, TERMS } from '../lib/policy.js';
import { useLoad } from '../lib/store.jsx';

function Answer({ a }) {
  const c = a.clause && clause(a.clause);
  if (!c) return <section className="sheet stack tight"><p className="muted">{a.text}</p><p className="verdict">Not sure</p><p>{a.answer || 'The sample policy does not say.'} Ask the insurer before you decide.</p></section>;
  return <section className="sheet stack"><div className="stack tight"><p className="muted">{a.text}</p><p className="verdict">{c.short}</p><div><CoverTag status={c.status} /></div></div>
    <p>{a.answer || c.plain}</p><div className="quote"><b>Clause {c.id}, {c.title.toLowerCase()}</b><p>{c.text}</p></div>
    <p className="muted small">{a.by === 'ai' ? 'Answered by AI, then checked against the clause above. It can still be wrong.' : 'Found by matching your words to the policy, not by AI.'}</p></section>;
}
export default function Cover() {
  const [params, setParams] = useSearchParams(), q0 = params.get('q') || '', [q, setQ] = useState(q0), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [filter, setFilter] = useState('all'), { data, set } = useLoad('/questions'), asked = useRef('');
  const ask = async text => { text = text.trim(); setQ(text); if (!text) return setErr('Type a treatment or an item on your bill'); asked.current = text; setErr(''); setBusy(true); setParams({ q: text }, { replace: true }); try { set(await request('POST', '/questions', { text })); } catch (e) { setErr(e.message); } setBusy(false); };
  useEffect(() => { if (data && q0 && asked.current !== q0) ask(q0); }, [data, q0]);
  const now = q0 && data?.find(a => a.text === q0), before = (data || []).filter(a => a !== now).slice(0, 4);
  return <><PageHead title="Is it covered?" sub="Type a treatment, an item on your bill, or a full question." />
    <div className="asks"><AskLine value={q} onChange={setQ} onAsk={() => ask(q)} busy={busy} error={err} /></div>
    <div className="picks">{['Cataract surgery', 'Ambulance', 'Dental filling', 'By when should I submit?'].map(x => <button key={x} className="pick" onClick={() => ask(x)}>{x}</button>)}</div>
    <div aria-live="polite">{now && <Answer a={now} />}</div>
    <div className="two">
      <section className="sheet stack"><h2>The whole policy</h2><div className="picks">{[['all', 'All'], ...Object.entries(COVER).map(([k, v]) => [k, v[1]])].map(([k, l]) => <button key={k} className="pick" aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}</button>)}</div>
        <ul className="rules">{CLAUSES.filter(c => filter === 'all' || c.status === filter).map(c => <li key={c.id}><span className="id">{c.id}</span><h3>{c.title}</h3><div><p>{c.text}</p><p className="muted small">{c.plain}</p></div></li>)}</ul></section>
      <div className="stack">{before.length > 0 && <section className="sheet stack tight"><h2>You asked before</h2>{before.map(a => <button key={a.text} className="link" onClick={() => ask(a.text)}>{a.text}</button>)}<div><button className="btn line" onClick={async () => { setParams({}); set(await request('DELETE', '/questions')); }}>Clear these</button></div></section>}
        <section className="sheet stack"><h2>Insurance words</h2><dl className="stack">{Object.entries(TERMS).map(([k, v]) => <div key={k}><dt><b>{k}</b></dt><dd className="muted">{v}</dd></div>)}</dl></section></div>
    </div></>;
}
