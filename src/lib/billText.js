// Turns the words found on a bill into the same shape the AI returns.
// No AI here: it looks for known words and takes the last amount on the line.
const KINDS = [['icu', /\bicu\b|intensive/i], ['room', /room|\bbed\b|ward/i], ['cataract', /cataract/i], ['dental', /dental|tooth/i], ['consumables', /glove|mask|consumable/i], ['ambulance', /ambulance/i], ['surgery', /surgery|surgical|operation|theatre/i]];
const SKIP = /total|patient|name|date|discharge|admi|bill no|phone|gst|page|paid|balance|address|age\b|clause|sample|invoice|policy/i;
const amount = l => { const m = [...l.matchAll(/(?:₹|rs\.?|inr)?\s*(\d{1,3}(?:,\d{2,3})+|\d{3,8})(?:\.\d{1,2})?(?![\d/-])/gi)]; return m.length ? +m.at(-1)[1].replace(/,/g, '') : 0; };
const MONTHS = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
export function findDate(t) {
  let m = t.match(/\b(\d{4})-(\d{2})-(\d{2})\b/); if (m) return m[0];
  m = t.match(/\b(\d{1,2})[./-](\d{1,2})[./-](\d{4})\b/); if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  m = t.match(/\b(\d{1,2})\s+([a-z]{3})[a-z]*\.?,?\s+(\d{4})\b/i); const n = m ? MONTHS.indexOf(m[2].toLowerCase()) : -1;
  return n < 0 ? '' : `${m[3]}-${String(n + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
}
export function readText(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean), at = re => findDate(lines.find(l => re.test(l) && findDate(l)) || '');
  const items = [];
  for (const l of lines) {
    const kind = KINDS.find(([, re]) => re.test(l))?.[0], n = amount(l);
    if (!n || findDate(l) || (!kind && SKIP.test(l)) || /total/i.test(l)) continue;
    if (!kind && !/[a-z]{4}/i.test(l)) continue;
    items.push({ name: l.replace(/\s*(\bRs\b|\bINR\b|[\d₹(:|×]).*$/i, '').trim() || 'Item', kind: kind || 'other', amount: n, days: +(l.match(/(\d{1,3})\s*(?:days?|nights?)/i)?.[1] || 0) });
    if (/2 eyes|both eyes/i.test(l)) items.at(-1).name += ' 2 eyes';
  }
  const totals = lines.filter(l => /total/i.test(l) && amount(l));
  const hospital = (lines.find(l => /(hospital|clinic|centre|center)/i.test(l) && !/discharge|admi/i.test(l)) || '').replace(/^(hospital|provider)\s*(name)?\s*:\s*/i, '');
  return { items, total: totals.length ? amount(totals.at(-1)) : 0, hospital, admitted: at(/admi|service|treatment/i), discharged: at(/discharge/i) };
}
