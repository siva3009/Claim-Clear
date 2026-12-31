import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Calculator, FilePlus2, IdCard, ScanSearch, ShieldCheck } from 'lucide-react';
import welcome from '../assets/welcome.webp';
import ClaimRows from '../components/ClaimRows.jsx';
import { Countdown, Loading } from '../components/ui.jsx';
import { request } from '../lib/api.js';
import { useLoad, useStore } from '../lib/store.jsx';

const ACTIONS = [
  ['/app/cover', 'Check cover', 'See what your plan covers', ShieldCheck, 'bg-soft text-link'],
  ['/app/estimate', 'Estimate my cost', 'Find out what you might pay', Calculator, 'bg-oksoft text-ok'],
  ['/app/claims/new', 'Submit a claim', 'Send a new claim for review', FilePlus2, 'bg-[#ffe7d6] text-[#a03f0a]'],
  ['/app/claims', 'Track a claim', 'Follow your claim’s progress', ScanSearch, 'bg-[#e0efff] text-[#1f5fae]'],
];
export default function Home() {
  const { user, setPanel } = useStore(), { data, error, reload } = useLoad('/claims'), draft = useLoad('/draft');
  useEffect(() => { document.title = 'Home · ClaimClear'; }, []);
  if (!data) return <Loading error={error} retry={reload} />;
  return <div className="mx-auto max-w-[1200px] space-y-8 px-5 py-6 md:px-8 md:py-10">
    <section className="relative overflow-hidden rounded-3xl bg-[#3b3bd6] px-6 pt-7 pb-40 text-white sm:py-10 md:px-12 lg:py-12">
      <img alt="" src={welcome} className="absolute right-[-8px] bottom-0 w-[242px] sm:right-[2%] sm:w-[43%] sm:max-w-[440px] lg:right-[5%]" />
      <div className="relative"><h1 className="text-[2.125rem] leading-tight font-semibold tracking-[-.03em] sm:text-[2.375rem] lg:text-[3.25rem]">Welcome back, {user.name.split(' ')[0]}</h1>
        <p className="mt-1 text-lg sm:text-[1.1875rem] lg:text-[1.375rem]">Your health insurance, in plain words.</p>
        <button className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-5 py-3 text-[1.0625rem] font-semibold text-[#3b3bd6] hover:bg-indigo-50 focus-visible:outline-white md:mt-7" onClick={() => setPanel('Member card')}><IdCard size={21} />View member card</button></div></section>
    {draft.data && <Countdown discharged={draft.data.discharged}><p>You have an unfinished claim{draft.data.treatment && ` for ${draft.data.treatment.toLowerCase()}`}.</p><div className="flex flex-wrap gap-x-6"><Link className="textlink" to="/app/claims/new?draft">Continue this claim<ArrowRight size={19} /></Link><button className="textlink" onClick={async () => draft.set(await request('DELETE', '/draft'))}>Delete it</button></div></Countdown>}
    <section><h2 className="mb-4 text-[1.625rem] leading-tight font-semibold tracking-tight md:text-[1.875rem]">Quick actions</h2>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{ACTIONS.map(([to, name, hint, Icon, color]) => <Link key={to} to={to} className="group flex flex-col rounded-2xl bg-sheet p-4 hover:shadow-lg hover:shadow-indigo-900/10 md:p-6">
        <span className="mb-4 flex w-full items-start justify-between md:mb-5"><span className={`grid size-11 place-items-center rounded-[14px] md:size-13 ${color}`}><Icon size={26} /></span><ArrowUpRight className="text-muted group-hover:text-link" size={22} /></span>
        <strong className="text-[1.1875rem] leading-tight font-semibold tracking-tight md:text-[1.4375rem]">{name}</strong><span className="mt-1 text-[0.9375rem] leading-tight text-muted md:text-[1.0625rem]">{hint}</span></Link>)}</div></section>
    <section><div className="mb-3 flex items-center justify-between"><h2 className="text-[1.625rem] font-semibold tracking-tight md:text-[1.875rem]">Recent claims</h2><Link to="/app/claims" className="textlink">View all claims<ArrowRight size={19} /></Link></div>
      <ClaimRows claims={data.slice(0, 3)} /></section></div>;
}
