import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Loading, Note, PageHead } from '../components/ui.jsx';
import { request } from '../lib/api.js';
import { clause, money } from '../lib/policy.js';
import { useLoad, useStore } from '../lib/store.jsx';

export default function Letter() {
  const { id } = useParams(), nav = useNavigate(), { setToast } = useStore(), { data: c, error, reload } = useLoad(`/claims/${id}`);
  const [pick, setPick] = useState(''), [d, setD] = useState({ text: '' }), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const draft = async key => { setPick(key); setMsg(''); setBusy(true); try { setD(await request('POST', '/letter-draft', { claimId: id, line: key })); } catch (e) { setMsg(e.message); } setBusy(false); };
  // Start with the largest amount already written, so there is never an empty page.
  useEffect(() => { if (c && !pick) { const top = [...c.lines].sort((a, b) => b.you - a.you)[0]; if (top?.you) draft(top.key); } }, [c]);
  if (!c) return <Loading error={error} retry={reload} />;
  const open = c.lines.filter(l => l.you > 0), line = c.lines.find(l => l.key === pick), rule = line?.clause && clause(line.clause);
  const copy = async () => { try { await navigator.clipboard.writeText(d.text); setToast('Letter copied'); } catch { setMsg('Your browser blocked copying. Select the text and copy it.'); } };
  const save = async () => { try { await request('POST', `/claims/${id}/letters`, { text: d.text }); setToast('Letter saved with the claim'); nav(`/app/claims/${id}`); } catch (e) { setMsg(e.message); } };
  return <><PageHead title="Write to the insurer" sub={`Claim ${id}, ${c.treatment.toLowerCase()}`} back={[`/app/claims/${id}`, 'Back to the claim']} />
    {open.length ? <div className="stack tight"><b id="which">Which amount do you want to ask about?</b><div className="picks" role="group" aria-labelledby="which">{open.map(l => <button key={l.key} className="pick" aria-pressed={pick === l.key} onClick={() => draft(l.key)}>{l.name}, {money(l.you)}</button>)}</div></div> : <Note tone="ok" icon="check">The plan paid every line of this bill in full.</Note>}
    <div className="two"><section className="stack"><label htmlFor="letter"><h2>{busy ? 'Writing your letter' : 'Your letter'}</h2></label><textarea id="letter" rows="15" value={d.text} aria-busy={busy} onChange={e => setD({ ...d, text: e.target.value })} />
        {msg && <Note tone="bad" icon="alert">{msg}</Note>}
        <div className="row flow actions"><a className="btn" href={`mailto:?subject=${encodeURIComponent(`Question about claim ${id}`)}&body=${encodeURIComponent(d.text)}`}>Open in my email</a><button className="btn line" disabled={!d.text.trim()} onClick={save}>Save with the claim</button><button className="btn line" disabled={!d.text.trim()} onClick={copy}>Copy</button></div>
        <p className="muted small">{d.by === 'ai' ? 'Drafted by AI, with the amounts checked. ' : ''}Read it and change anything you want. ClaimClear never sends it for you.</p></section>
      {line && <section className="sheet stack tight"><h2>Before you send it</h2>{rule ? <><p>The policy has a rule for this amount. If it explains the difference, a letter may not change the result.</p><div className="quote" style={{ marginTop: 8 }}><b>Clause {rule.id}, {rule.title.toLowerCase()}</b><p>{rule.text}</p></div></> : <p>The sample policy does not mention this item, so asking is a good idea.</p>}</section>}
    </div></>;
}
