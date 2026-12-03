import { lazy, Suspense, useEffect } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import DemoPresenterController from './components/DemoPresenterController';
const LandingPage = lazy(() => import('./pages/LandingPage'));
const SessionSetupPage = lazy(() => import('./pages/SessionSetupPage'));
const WorkspacePlaceholder = lazy(() => import('./pages/WorkspacePlaceholder'));
const ResultsPage = lazy(() => import('./pages/ResultsPage'));
const ResearcherDashboard = lazy(() => import('./pages/ResearcherDashboard'));
const DemoPage = lazy(() => import('./pages/DemoPage'));
const DemoQuickStart = lazy(() => import('./pages/DemoQuickStart'));
const InterventionGallery = lazy(() => import('./pages/InterventionGallery'));
function RouteScroll() {
  const { hash, pathname } = useLocation();
  useEffect(() => {
    if (!hash) { window.scrollTo({ top: 0, behavior: 'instant' }); return; }
    const focus = () => {
      const target = document.getElementById(hash.slice(1));
      if (!target) return false;
      if (target instanceof HTMLDetailsElement) target.open = true;
      target.scrollIntoView();
      if (hash === '#main-content') target.focus({ preventScroll: true });
      return true;
    };
    if (focus()) return;
    const observer = new MutationObserver(() => { if (focus()) observer.disconnect(); });
    observer.observe(document.getElementById('main-content')!, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [hash, pathname]);
  return null;
}

function ComingSoon() {
  return <main className="coming-soon page-width">
    <p className="tr-eyebrow">Page unavailable</p><h1>We couldn’t find that page.</h1>
    <Link to="/" className="tr-button tr-primary">Back to TaskReturn</Link>
  </main>;
}

export default function App() {
  const { pathname } = useLocation();
  const focused = pathname.startsWith('/demo') || pathname.startsWith('/symposium') ||
    ['/research/setup', '/workspace', '/results', '/researcher/dashboard'].includes(pathname);
  return <>
    <a href="#main-content" className="skip-link">Skip to content</a>
    <RouteScroll/>
    {!focused && <Navbar/>}
    <div id="main-content" tabIndex={-1}>
      <Suspense fallback={<main className="route-loading" role="status">Loading TaskReturn…</main>}>
        <div className={pathname === '/research/setup' || pathname === '/workspace' ? undefined : 'route-enter'} key={pathname}>
          <Routes>
            <Route path="/" element={<LandingPage/>}/>
            <Route path="/demo" element={<DemoPage/>}/>
            <Route path="/demo/quick" element={<DemoQuickStart/>}/>
            <Route path="/demo/customize" element={<SessionSetupPage mode="demo"/>}/>
            <Route path="/demo/interventions" element={<InterventionGallery/>}/>
            <Route path="/research/setup" element={<SessionSetupPage mode="research"/>}/>
            <Route path="/workspace" element={<WorkspacePlaceholder/>}/>
            <Route path="/results" element={<ResultsPage/>}/>
            <Route path="/researcher/dashboard" element={<ResearcherDashboard/>}/>
            <Route path="/symposium" element={<Navigate to="/demo" replace/>}/>
            <Route path="/symposium/live" element={<Navigate to="/demo/quick" replace/>}/>
            <Route path="/symposium/interventions" element={<Navigate to="/demo/interventions" replace/>}/>
            <Route path="*" element={<ComingSoon/>}/>
          </Routes>
        </div>
      </Suspense>
    </div>
    <DemoPresenterController key={pathname}/>
    {!focused && <div className="page-width"><Footer/></div>}
  </>;
}
