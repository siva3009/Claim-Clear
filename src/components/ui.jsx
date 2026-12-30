import { useEffect, useId, useRef } from 'react';
import { Link } from 'react-router-dom';
import { clause, money } from '../lib/policy.js';
import { STAGES } from '../lib/api.js';
import Icon from './Icon.jsx';

export function PageHead({ title, sub, back, children }) {
  const ref = useRef();
  useEffect(() => { document.title = `${title} · ClaimClear`; ref.current?.focus({ preventScroll: true }); }, [title]);
  return <header className="page-head"><div>
    {back && <Link className="link no-print" to={back[0]}><Icon name="back" size={18} />{back[1]}</Link>}
    <h1 ref={ref} tabIndex={-1}>{title}</h1>{sub && <p>{sub}</p>}
  </div>{children && <div className="row flow no-print">{children}</div>}</header>;
}
export function Field({ label, error, hint, rupee, ...rest }) {
  const id = useId();
  return <div className={'field' + (error ? ' bad' : '')}><label htmlFor={id}>{label}</label>
    <div className="control">{rupee && <span aria-hidden="true">₹</span>}<input id={id} aria-invalid={!!error} aria-describedby={error || hint ? id + 'h' : undefined} {...rest} /></div>
    {error ? <span className="error" id={id + 'h'}><Icon name="alert" size={16} />{error}</span> : hint && <span className="hint" id={id + 'h'}>{hint}</span>}</div>;
}
export const Note = ({ tone = '', icon = 'shield', children }) => <div className={'note ' + tone}><Icon name={icon} size={20} /><div>{children}</div></div>;
export const Tag = ({ tone = '', children }) => <span className={'tag ' + tone}>{children}</span>;
export const COVER = { partly: ['part', 'Covered, with a limit'], not: ['bad', 'Not covered'], info: ['', 'Rule to follow'] };
export const CoverTag = ({ status }) => <Tag tone={COVER[status][0]}>{COVER[status][1]}</Tag>;
export const Mark = ({ children }) => <span className="mark num">{children}</span>;
export const Split = ({ plan, you }) => <div className="split" role="img" aria-label={`Plan pays ${money(plan)}, you pay ${money(you)}`}>{plan > 0 && <i className="plan" style={{ flexGrow: plan }} />}{you > 0 && <i className="you" style={{ flexGrow: you }} />}</div>;
export const Owed = ({ plan, you, label = 'You may need to pay' }) => <div className="stack tight" style={{ gap: 14 }}><div className="owed"><div><span>{label}</span><span className="big"><Mark>{money(you)}</Mark></span></div><div><span className="muted">Plan pays{plan + you > 0 && ` ${Math.round(plan / (plan + you) * 100)}%`}</span><b className="num" style={{ fontSize: '1.5rem', lineHeight: 1.1 }}>{money(plan)}</b></div></div><Split plan={plan} you={you} /></div>;

// Every line of a bill with the reason beside it, so nobody has to open anything to learn why.
export const Lines = ({ lines, plan, you }) => <ul className="ledger">
  <li className="head"><span>Item on the bill</span><span className="amt">Plan pays</span><span className="amt">You pay</span><span>Why</span></li>
  {lines.map(l => <li key={l.key}><div><h3>{l.name}</h3><span className="muted small num">Billed {money(l.billed)}</span></div><span className="amt plan num">{money(l.paid)}</span><span className="amt you num">{l.you ? <Mark>{money(l.you)}</Mark> : money(0)}</span>
    <div className="why"><p>{l.why}</p>{l.clause && <details><summary>Read clause {l.clause}</summary><p>{clause(l.clause).text}</p></details>}</div></li>)}
  {plan !== undefined && <li className="total"><span>Total</span><span className="amt plan num">{money(plan)}</span><span className="amt you num"><Mark>{money(you)}</Mark></span></li>}
</ul>;

export const ClaimList = ({ claims }) => <ul className="sheet claims">{claims.map(c => <li key={c.id}><Link to={`/app/claims/${c.id}`}><span><h3>{c.treatment}</h3><span className="muted small">{c.id}, sent {day(c.submitted)}</span></span><span className="st"><Tag tone={c.stage > 2 ? 'ok' : ''}>{STAGES[c.stage]}</Tag></span><span className="num">{c.you ? <>You pay <Mark>{money(c.you)}</Mark></> : 'Paid in full'}</span></Link></li>)}</ul>;

const DETAIL = ['We have your claim', 'All your documents were read', 'The insurer is checking the bill against the policy', 'You will see the final amount', 'Money reaches your bank'];
const state = (i, stage) => i < stage || stage === 4 ? 'done' : i === stage ? 'now' : 'next';
export const Stages = ({ stage }) => <ol className="stages">{STAGES.map((s, i) => { const x = state(i, stage); return <li key={s} className={x} aria-current={x === 'now' ? 'step' : undefined}><span className="dot">{x === 'done' ? <Icon name="check" size={18} /> : i + 1}</span><b>{s}</b><p>{x === 'now' ? `You are here. ${DETAIL[i]}.` : DETAIL[i]}</p></li>; })}</ol>;
export const Meter = ({ stage }) => <div className="stack tight"><div className="meter" aria-hidden="true">{STAGES.map((s, i) => <i key={s} className={state(i, stage)} />)}</div><p><b>{STAGES[stage]}</b>{stage < 4 && `. Next: ${STAGES[stage + 1].toLowerCase()}`}</p></div>;
export const Loading = ({ error, retry }) => error ? <Note tone="bad" icon="alert">{error} <button className="link" onClick={retry}>Try again</button></Note> : <p className="muted" role="status">Loading…</p>;
export const day = d => new Date(d + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
