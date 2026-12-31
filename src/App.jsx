import { useEffect } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { useStore } from './lib/store.jsx';
import Shell from './components/Shell.jsx';
import Landing from './pages/Landing.jsx';
import Auth from './pages/Auth.jsx';
import Dashboard from './pages/Home.jsx';
import Estimate from './pages/Estimate.jsx';
import Cover from './pages/Cover.jsx';
import Claims from './pages/Claims.jsx';
import Claim from './pages/Claim.jsx';
import NewClaim from './pages/NewClaim.jsx';
import Letter from './pages/Letter.jsx';
import Settings from './pages/Settings.jsx';
import NotFound from './pages/NotFound.jsx';

function Private() {
  const { user } = useStore(), { pathname } = useLocation();
  if (user === undefined) return null;
  return user ? <Shell><Outlet /></Shell> : <Navigate to="/sign-in" replace state={{ from: pathname }} />;
}

// A new claim number starts the page afresh, so one claim's letter never shows on another.
const Fresh = ({ page: P }) => <P key={useParams().id} />;

export default function App() {
  const { pathname } = useLocation(), { toast } = useStore();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return <>
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/sign-in" element={<Auth key="in" />} />
      <Route path="/sign-up" element={<Auth key="up" isNew />} />
      <Route path="/app" element={<Private />}>
        <Route index element={<Dashboard />} />
        <Route path="estimate" element={<Estimate />} />
        <Route path="cover" element={<Cover />} />
        <Route path="claims" element={<Claims />} />
        <Route path="claims/new" element={<NewClaim />} />
        <Route path="claims/:id" element={<Fresh page={Claim} />} />
        <Route path="claims/:id/letter" element={<Fresh page={Letter} />} />
        <Route path="ask" element={<Navigate to="/app/cover" replace />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
    <div role="status" aria-live="polite">{toast && <div className="fixed bottom-7 left-1/2 z-40 max-w-[90vw] -translate-x-1/2 rounded-full bg-ink px-6 py-3 font-semibold text-sheet">{toast}</div>}</div>
  </>;
}
