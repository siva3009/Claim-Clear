// A sentence the person completes. A full question works too.
export default function AskLine({ value, onChange, onAsk, busy, error }) {
  return <form onSubmit={e => { e.preventDefault(); onAsk(); }} noValidate><div className="ask"><label htmlFor="ask">Is</label>
    <input id="ask" aria-label="Treatment, item or question" aria-invalid={!!error} aria-describedby={error ? 'ask-e' : undefined} placeholder="cataract surgery" maxLength={300} value={value} onChange={e => onChange(e.target.value)} autoComplete="off" /><span>covered?</span>
    <button className="btn" disabled={busy}>{busy ? 'Checking' : 'Check'}</button></div>{error && <p className="error" id="ask-e" style={{ paddingTop: 8 }}>{error}</p>}</form>;
}
