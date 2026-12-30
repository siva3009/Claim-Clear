const PATHS = {
  camera: <><path d="M3 8a2 2 0 0 1 2-2h2l2-2h6l2 2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><circle cx="12" cy="13" r="3.5" /></>,
  home: <path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" /></>,
  plus: <path d="M12 5v14M5 12h14" />, check: <path d="M5 12.5l4.5 4.5L19 7.5" />, back: <path d="M15 5l-7 7 7 7" />, next: <path d="M9 5l7 7-7 7" />,
  chat: <path d="M4 5h16v11H9l-5 4z" />, send: <path d="M4 12l17-8-6 17-3-7z" />, clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 3" /></>,
  shield: <><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M8.5 12l2.5 2.5 4.5-4.5" /></>, file: <path d="M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h7" />,
  alert: <path d="M12 3l10 18H2zM12 10v5M12 18h.01" />, rupee: <path d="M7 4h11M7 9h11M7 4c8 0 8 10 0 10l8 7" />, exit: <path d="M10 4H5v16h5M9 12h12M17 8l4 4-4 4" />, pen: <path d="M4 20l1-5L16 4l4 4L9 19zM14 6l4 4" />,
};
export default function Icon({ name, size = 22 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{PATHS[name]}</svg>;
}
// A bill with one line marked: indigo for the bill, amber for you.
export const Logo = () => <svg width="30" height="34" viewBox="0 0 30 34" aria-hidden="true"><path d="M1 1h28v32l-4.67-4-4.66 4L15 29l-4.67 4-4.66-4L1 33z" fill="#3b3bd6" /><path d="M7 9h16" stroke="#fff" strokeWidth="3" /><path d="M7 18h16" stroke="#ffc27a" strokeWidth="7" /></svg>;
