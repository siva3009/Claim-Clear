import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, ChevronRight, CircleHelp, IdCard, Menu, X } from 'lucide-react';
import { deadline, LIMITS, money } from '../lib/policy.js';
import { useLoad, useStore } from '../lib/store.jsx';
import { Brand, day, iso } from './ui.jsx';

const NAV = [['/app', 'Home'], ['/app/claims', 'My claims'], ['/app/cover', 'My cover']];
export default function Shell({ children }) {
  const { user, signOut, panel, setPanel } = useStore(), nav = useNavigate(), { pathname } = useLocation(), box = useRef();
  const plan = useLoad('/policy').data, { data: draft, reload } = useLoad('/draft'), due = draft && deadline(draft.discharged, iso()), claims = useLoad('/claims').data, paid = claims?.find(c => c.stage === 3), [seen, setSeen] = useState(false);
  useEffect(() => { panel ? box.current.open || box.current.showModal() : box.current.close(); }, [panel]);
  useEffect(() => { setPanel(''); reload(); }, [pathname]);
  const open = p => { if (p === 'Notifications') setSeen(true); setPanel(p); }, go = to => { setPanel(''); nav(to); };
  const row = (label, on) => <button key={label} className="flex min-h-12 w-full items-center justify-between font-medium" onClick={on}>{label}<ChevronRight className="text-muted" /></button>;
  const initials = user.name.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  return <>
    <a className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-sheet focus:p-4" href="#main" onClick={e => { e.preventDefault(); document.getElementById('main').focus(); }}>Skip to content</a>
    <header className="bg-sheet"><div className="mx-auto flex h-18 max-w-[1200px] items-center justify-between px-5 md:h-20 md:px-8"><Brand />
      <nav aria-label="Main" className="hidden h-full gap-10 md:flex">{NAV.map(([to, label]) => <NavLink key={to} to={to} end={to === '/app'} className={({ isActive }) => `flex items-center border-b-[3px] pt-1 text-lg font-medium hover:text-link ${isActive ? 'border-primary text-link' : 'border-transparent'}`}>{label}</NavLink>)}</nav>
      <div className="flex items-center gap-1 md:gap-3">
        <button className="hidden min-h-11 items-center gap-2 p-2 text-[1.0625rem] font-medium hover:text-link lg:flex" onClick={() => open('Help')}><CircleHelp size={21} />Help</button>
        <button aria-label="Notifications" className="relative p-2.5 hover:text-link" onClick={() => open('Notifications')}><Bell size={23} />{(paid || draft) && !seen && <span className="absolute top-2 right-2.5 size-2.5 rounded-full border-2 border-sheet bg-[#d8453c]" />}</button>
        <button aria-label={`${initials} Profile`} className="flex items-center gap-2 md:ml-2 md:border-l md:border-rule md:pl-6" onClick={() => open('Profile')}><span className="grid size-10 place-items-center rounded-full bg-soft text-lg font-semibold text-link">{initials}</span><ChevronDown className="hidden md:block" size={18} /></button>
        <button aria-label="Menu" className="p-2 md:hidden" onClick={() => open('Menu')}><Menu /></button>
      </div></div></header>
    <main id="main" tabIndex={-1}>{children}</main>
    <dialog ref={box} aria-labelledby="panel" className="w-[min(92%,520px)] rounded-3xl p-6 text-lg md:p-8" onClose={() => setPanel('')} onClick={e => e.target === box.current && setPanel('')}>
      <div className="mb-5 flex items-center justify-between"><h2 id="panel" className="text-[1.75rem] font-semibold">{panel}</h2><button aria-label="Close" className="rounded-full bg-ground p-2.5" onClick={() => setPanel('')}><X size={22} /></button></div>
      <div className="space-y-4">
        {panel === 'Menu' && <div>{NAV.map(([to, label]) => row(label, () => go(to)))}{row('Help', () => setPanel('Help'))}{row('Settings', () => go('/app/settings'))}</div>}
        {['Profile', 'Member card'].includes(panel) && plan && <><div className="rounded-2xl bg-[#3b3bd6] p-6 text-white"><p className="mb-6 flex items-center justify-between font-semibold">ClaimClear <IdCard /></p><strong className="text-2xl font-semibold">{user.name}</strong><p>{plan.name}, member {plan.number}</p><p>Ends {day(plan.to)}</p></div>
          <p className="text-muted">Cover left this year: <strong className="font-semibold text-ink">{money(plan.left)}</strong> of {money(plan.sum)}. This is a sample card. A hospital cannot use it.</p>
          {panel === 'Profile' && <div>{row('Settings', () => go('/app/settings'))}{row('Sign out', async () => { setPanel(''); nav('/'); await signOut(); })}</div>}</>}
        {panel === 'Notifications' && draft && <button className="w-full rounded-xl bg-tint p-5 text-left" onClick={() => go('/app/claims/new?draft')}>You have an unfinished claim. {due?.text} <strong className="font-semibold text-link">Continue</strong></button>}
        {panel === 'Notifications' && (paid ? <button className="w-full rounded-xl bg-tint p-5 text-left" onClick={() => go(`/app/claims/${paid.id}`)}>Your plan paid {money(paid.insurer)} for {paid.treatment.toLowerCase()} ({paid.id}). <strong className="font-semibold text-link">View details</strong></button> : !draft && <p className="text-muted">Nothing new.</p>)}
        {panel === 'Help' && <><p><strong className="font-semibold">What is a claim?</strong><br />A request for your insurer to pay its share of a hospital bill.</p><p><strong className="font-semibold">When should I submit my claim?</strong><br />Within 30 days of leaving hospital (clause 4.3).</p><p><strong className="font-semibold">What is a co-pay?</strong><br />Your share of a bill. With a 10% co-pay on ₹10,000, you pay ₹1,000.</p><p><strong className="font-semibold">What is a limit?</strong><br />The most the plan pays for one item, such as room rent.</p><p><strong className="font-semibold">What is the sum insured?</strong><br />The most the plan pays for all your claims in one year. In this plan it is {money(LIMITS.sum)}.</p><p><strong className="font-semibold">What is pre-authorisation?</strong><br />Asking your insurer for approval before a planned hospital stay (clause 4.1).</p></>}
      </div></dialog></>;
}
