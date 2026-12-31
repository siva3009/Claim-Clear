import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { request } from './api.js';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);
const PREF = 'claimclear-prefs';
const readPrefs = () => { try { return JSON.parse(localStorage.getItem(PREF)) || {}; } catch { return {}; } };

export function Store({ children }) {
  const [user, setUser] = useState(undefined);            // undefined: still checking
  const [prefs, setPrefs] = useState(() => ({ theme: 'system', large: false, contrast: false, lang: 'en', ...readPrefs() }));
  const [toast, setToast] = useState(''), [panel, setPanel] = useState('');

  useEffect(() => { request('GET', '/session').then(setUser, () => setUser(null)); }, []);
  useEffect(() => {
    try { localStorage.setItem(PREF, JSON.stringify(prefs)); } catch { /* storage blocked */ }
    const el = document.documentElement, dark = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => { el.dataset.mode = prefs.theme === 'system' ? (dark.matches ? 'dark' : 'light') : prefs.theme; };
    el.classList.toggle('large', prefs.large); el.classList.toggle('contrast', prefs.contrast);
    apply(); dark.addEventListener('change', apply);
    return () => dark.removeEventListener('change', apply);
  }, [prefs]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 3500); return () => clearTimeout(t); }, [toast]);

  const value = {
    user, prefs, toast, setToast, panel, setPanel,
    setPref: (k, v) => setPrefs(p => ({ ...p, [k]: v })),
    signIn: async body => setUser(await request('POST', '/session', body)),
    signOut: async () => { await request('DELETE', '/session'); setUser(null); },
    rename: async name => setUser(await request('PATCH', '/session', { name })),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// Loads a path. Returns { data, error, reload, set }.
export function useLoad(path) {
  const [s, setS] = useState({ data: null, error: '' });
  const reload = useCallback(() => request('GET', path).then(data => setS({ data, error: '' }), e => setS({ data: null, error: e.message })), [path]);
  useEffect(() => { setS({ data: null, error: '' }); reload(); }, [reload]);
  return { ...s, reload, set: data => setS({ data, error: '' }) };
}
