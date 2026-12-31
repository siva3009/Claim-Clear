import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2, Search, X } from 'lucide-react';
import art from '../assets/tracker.svg';
import ClaimRows from '../components/ClaimRows.jsx';
import { Loading, Page } from '../components/ui.jsx';
import { money } from '../lib/policy.js';
import { useLoad } from '../lib/store.jsx';

const plain = t => t.toLowerCase().replace(/[\s,-]/g, '');
const FILTERS = { All: () => true, 'In review': c => c.stage < 3, Paid: c => c.stage === 3 };
export default function Claims() {
  const { data, error, reload } = useLoad('/claims'), [q, setQ] = useState(''), [filter, setFilter] = useState('All');
  if (!data) return <Loading error={error} retry={reload} />;
  const found = data.filter(c => [c.treatment, c.hospital, c.id, money(c.billed)].some(t => plain(t).includes(plain(q)))), shown = found.filter(FILTERS[filter]);
  return <Page title="My claims" sub="Track your claims and see what your plan paid." back={['/app', 'Back to home']} art={art}>
    <section className="overflow-hidden rounded-3xl bg-sheet"><div className="flex flex-col gap-4 p-4 md:p-6 lg:flex-row lg:items-center lg:justify-between">
      <div className="relative lg:w-[47%]"><Search size={21} className="absolute top-4.5 left-4 text-muted" /><input className="mt-0! pl-12!" aria-label="Search by claim number, hospital or treatment" placeholder="Search by ID, hospital or treatment" value={q} onChange={e => setQ(e.target.value)} />{q && <button aria-label="Clear search" className="absolute top-1 right-1 p-3" onClick={() => setQ('')}><X size={19} /></button>}</div>
      <div role="group" aria-label="Filter by status" className="flex gap-1 rounded-full bg-tint p-1">{Object.entries(FILTERS).map(([k, f]) => <button key={k} aria-pressed={k === filter} onClick={() => setFilter(k)} className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full px-2 font-medium whitespace-nowrap text-muted hover:text-link aria-pressed:bg-primary aria-pressed:text-white sm:px-5 sm:text-lg">{k} <span className="text-sm">({found.filter(f).length})</span></button>)}</div></div>
      <p className="sr-only" role="status">{shown.length} claims found</p><ClaimRows claims={shown} full />
      {!shown.length && <div className="p-10 text-center"><h2 className="text-2xl font-semibold">No matching claims</h2><button className="textlink" onClick={() => { setQ(''); setFilter('All'); }}>Clear search and filters</button></div>}</section>
    <Link className="btn mt-6" to="/app/claims/new"><FilePlus2 size={21} />Submit a claim</Link></Page>;
}
