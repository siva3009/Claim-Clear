import { Link } from 'react-router-dom';
import { Bone, ChevronRight, Eye, Stethoscope } from 'lucide-react';
import { money } from '../lib/policy.js';
import { day, Status } from './ui.jsx';

// The same rows on Home and My claims. "full" adds the plan paid column.
const COLS = 'md:grid md:grid-cols-[minmax(0,2.4fr)_1fr_1fr_1fr_1fr_20px] md:gap-3';
export default function ClaimRows({ claims, full }) {
  return <div className="divide-y divide-rule overflow-hidden rounded-2xl bg-sheet">
    {full && claims.length > 0 && <div className={`hidden bg-tint px-6 py-3 text-[0.9375rem] font-medium text-muted ${COLS}`}><span>Treatment</span><span>Submitted</span><span>Claimed</span><span>Plan paid</span><span>Status</span></div>}
    {claims.map(c => { const Icon = /cataract|eye/i.test(c.treatment) ? Eye : /knee|bone/i.test(c.treatment) ? Bone : Stethoscope, paid = c.stage === 3 ? money(c.insurer) : 'Not decided';
      return <Link key={c.id} to={`/app/claims/${c.id}`} className={`flex w-full items-center gap-3 px-4 py-5 hover:bg-tint focus-visible:-outline-offset-2 md:px-6 ${full ? COLS + ' md:items-center' : 'md:gap-5'}`}>
        <span className="flex min-w-0 flex-1 items-center gap-4"><span className="hidden size-12 shrink-0 place-items-center rounded-full bg-tint text-link lg:grid"><Icon size={23} /></span>
          <span className="min-w-0"><strong className="block text-[1.0625rem] leading-tight font-semibold md:text-lg">{c.treatment}</strong><span className="block text-sm text-muted [overflow-wrap:anywhere] md:text-base">{c.hospital}</span><span className="text-sm text-muted">{c.id}<span className="md:hidden">, {day(c.submitted)}</span></span></span></span>
        <span className={`hidden text-muted md:block ${full ? '' : 'w-[20%]'}`}>{day(c.submitted)}</span>
        <span className={`flex flex-col items-end gap-1 ${full ? 'md:contents' : 'md:w-[34%] md:flex-row md:items-center md:justify-between md:pr-6'}`}><strong className="text-lg font-semibold">{money(c.billed)}</strong>
          {full && <span className="text-sm text-muted md:text-base">{c.stage === 3 && <span className="md:hidden">Paid </span>}{paid}</span>}<span className="md:w-28"><Status stage={c.stage} /></span></span>
        <ChevronRight size={20} className="text-muted" /></Link>; })}</div>;
}
