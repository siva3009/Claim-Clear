import { useEffect, useId, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, ChevronDown, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import { clause, deadline, money } from '../lib/policy.js';

// The C is a bill: the long part is what the plan pays, the short amber part is what you pay.
export const Logo = () => <svg viewBox="3 3 58 58" className="size-9 flex-none" aria-hidden="true"><path fill="currentColor" d="M28.99 60.84A29 29 0 1 1 53.55 12.60L43.89 21.29A16 16 0 1 0 29.45 47.80Z" /><path fill="var(--logo-you)" d="M53.55 51.40A29 29 0 0 1 32.99 60.98L33.44 47.93A16 16 0 0 0 43.89 42.71Z" /></svg>;
export const Brand = ({ to = '/app' }) => <Link to={to} className="flex items-center gap-2 text-[1.625rem] font-bold tracking-tight text-link md:text-[1.875rem]"><Logo />ClaimClear</Link>;

// Page frame: back link, large title, one line of help and the drawing on the right.
export function Page({ title, sub, back, art, badge, children }) {
  const ref = useRef();
  useEffect(() => { document.title = `${title} · ClaimClear`; ref.current?.focus({ preventScroll: true }); }, [title]);
  return <div className="mx-auto max-w-[1200px] px-5 pt-4 pb-12 md:px-8 md:pt-6">
    {back && <Link to={back[0]} className="textlink no-print"><ArrowLeft size={19} />{back[1]}</Link>}
    <div className="relative mt-2 mb-6 md:mt-4 md:mb-9 md:min-h-24">
      <div className="flex flex-wrap items-center gap-3 sm:gap-5"><h1 ref={ref} tabIndex={-1} className="text-[2.125rem] leading-[1.15] font-semibold tracking-[-.035em] sm:text-[2.75rem] md:text-[3.25rem]">{title}</h1>{badge}</div>
      {sub && <p className="mt-2 text-lg leading-snug text-muted md:max-w-[68%] md:text-[1.3125rem]">{sub}</p>}
      {art && <img src={art} alt="" className="no-print absolute right-0 -bottom-1 hidden w-48 md:block lg:right-8 lg:w-60" />}
    </div>{children}</div>;
}
export const CardHead = ({ icon: Icon, children }) => <h2 className="flex items-center gap-3 text-[1.5625rem] font-semibold tracking-tight"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-soft text-link"><Icon size={24} /></span>{children}</h2>;
export const Status = ({ stage, big }) => <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 font-semibold whitespace-nowrap ${big ? 'text-base' : 'text-sm md:text-[0.9375rem]'} ${stage < 2 ? 'bg-warnsoft text-warn' : 'bg-oksoft text-ok'}`}><span className="size-1.5 rounded-full bg-current" />{['Submitted', 'In review', 'Approved', 'Paid'][stage]}</span>;

const TONES = { '': [Info, 'bg-tint'], warn: [TriangleAlert, 'bg-warnsoft text-warn'], bad: [TriangleAlert, 'bg-badsoft text-bad'], ok: [CircleCheck, 'bg-oksoft text-ok'] };
export function Note({ tone = '', children, ...rest }) { const [Icon, look] = TONES[tone]; return <div className={`flex gap-3 rounded-xl p-4 text-[1.0625rem] leading-snug ${look}`} {...rest}><Icon size={21} className="mt-0.5" /><div className="min-w-0">{children}</div></div>; }

export const iso = (back = 0) => { const d = new Date(Date.now() - back * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
// Counts down the days left to send a claim. Amber in the last week.
export function Countdown({ discharged, children, ...rest }) {
  const d = deadline(discharged, iso()); if (!d && !children) return null;
  return <Note tone={d && d.left <= 7 ? 'warn' : ''} {...rest}>{d && <><strong className="font-semibold">{d.text}</strong> {d.left < 0 ? `The last day was ${day(d.last)}, so the insurer may refuse it (clause 4.3).` : `The last day is ${day(d.last)} (clause 4.3).`}</>}{children}</Note>;
}

export function Field({ label, error, hint, rupee, className = '', ...rest }) {
  const id = useId();
  return <div className={`flex min-w-0 flex-col justify-end ${className}`}><label htmlFor={id} className="text-base font-medium sm:text-lg">{label}</label>
    <span className="relative block">{rupee && <span className="absolute top-1 bottom-0 left-3.5 flex items-center text-muted" aria-hidden="true">₹</span>}<input id={id} aria-invalid={!!error} aria-describedby={error || hint ? id + 'h' : undefined} className={rupee ? 'pl-8!' : ''} {...rest} /></span>
    {(error || hint) && <span id={id + 'h'} className={`mt-1 ${error ? 'font-semibold text-bad' : 'text-muted'}`}>{error || hint}</span>}</div>;
}

// Green is always what the plan pays. Amber is always what you pay.
export const Split = ({ plan, you, tall }) => <div role="img" aria-label={`Plan pays ${money(plan)}, you pay ${money(you)}`} className={`flex overflow-hidden rounded-full bg-mark ${tall ? 'h-6' : 'h-5'}`}><div className="bg-plan transition-all" style={{ width: `${plan + you ? plan / (plan + you) * 100 : 0}%` }} /></div>;
export function PlanAndYou({ plan, you, tall }) {
  const pct = plan + you ? Math.round(plan / (plan + you) * 100) : 0;
  return <><Split plan={plan} you={you} tall={tall} /><div className="mt-4 flex flex-wrap items-start justify-between gap-2 font-semibold">
    <div className="text-plan"><p className="text-base sm:text-lg">Plan pays <span className="font-normal">({pct}%)</span></p><p className="mt-1 text-[1.625rem] leading-tight tracking-tight sm:text-[2.25rem]">{money(plan)}</p></div>
    <div className="text-right"><p className="text-base sm:text-lg">You pay <span className="font-normal">({100 - pct}%)</span></p><p className="mark mt-1 text-[1.625rem] leading-tight tracking-tight sm:text-[2.25rem]">{money(you)}</p></div></div></>;
}
export const Clause = ({ id }) => id ? <details className="group"><summary className="flex min-h-10 w-fit cursor-pointer list-none items-center gap-2 font-medium text-link hover:underline"><BookOpen size={17} />Clause {id}<ChevronDown size={16} className="group-open:rotate-180" /></summary><p className="mb-1 rounded-xl bg-tint p-4">{clause(id).text}</p></details> : <p className="py-2 text-muted">No clause in the sample policy</p>;
export const Loading = ({ error, retry }) => <div className="mx-auto max-w-[1200px] p-8">{error ? <Note tone="bad">{error} <button className="font-semibold underline" onClick={retry}>Try again</button></Note> : <p className="text-muted" role="status">Loading…</p>}</div>;
export const day = d => d ? new Date(d + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
export const Foot = ({ children }) => <p className="mt-6 flex items-start justify-center gap-2 text-base leading-snug text-muted"><Info size={18} className="mt-0.5" /><span>{children}</span></p>;
