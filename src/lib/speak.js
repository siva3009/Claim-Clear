// Reads text aloud with the voices already on the device. Nothing is sent by this code to a server.
const RUPEES = { en: 'rupees', ta: 'ரூபாய்' }, TAG = { en: 'en-IN', ta: 'ta-IN' };
// One piece for each sentence, because some browsers stop in the middle of long text.
export const pieces = (text, lang) => text.replace(/₹([\d,]+)/g, (_, n) => `${n.replace(/,/g, '')} ${RUPEES[lang]}`).split(/(?<=[.?!])\s+/).filter(Boolean);
// Android writes ta_IN, other systems write ta-IN.
export const pickVoice = (voices, lang) => { const code = v => v.lang.replace('_', '-').toLowerCase(), all = voices.filter(v => code(v).split('-')[0] === lang); return all.find(v => code(v) === TAG[lang].toLowerCase()) || all[0]; };

// The list of voices can arrive a moment after the page opens.
const voices = synth => new Promise(done => { const now = synth.getVoices(); if (now.length) return done(now); const end = () => { clearTimeout(t); synth.removeEventListener('voiceschanged', end); done(synth.getVoices()); }, t = setTimeout(end, 1500); synth.addEventListener('voiceschanged', end); });

// Calls onEnd('') when finished and onEnd('none') when it cannot speak. Returns a function that stops it.
export function speak(text, lang, onEnd) {
  const synth = globalThis.speechSynthesis; let live = true;
  const end = why => { if (live) { live = false; onEnd(why); } };
  if (!synth) { end('none'); return () => {}; }
  synth.cancel();
  voices(synth).then(list => {
    if (!live) return;
    const voice = pickVoice(list, lang); if (!voice) return end('none');
    const parts = pieces(text, lang);
    parts.forEach((p, i) => { const u = new SpeechSynthesisUtterance(p); u.voice = voice; u.lang = voice.lang; u.rate = .95; u.onerror = () => { if (live) { end('none'); synth.cancel(); } }; if (i === parts.length - 1) u.onend = () => end(''); synth.speak(u); });
  });
  return () => { if (live) { live = false; synth.cancel(); } };
}
