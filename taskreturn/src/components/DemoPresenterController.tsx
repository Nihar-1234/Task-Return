import { useEffect, useState } from 'react';
import { BarChart3, ChevronDown, Eye, Gauge, Home, RefreshCw, Route, Sparkles } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useSession } from '../context/SessionContext';
import { demoShortcutDestination, DEMO_PATHS, presenterShortcutAllowed } from '../engine/demoMode';
import '../styles/demo.css';

export default function DemoPresenterController() {
  const { activeSession, sessionResult, resetDemo } = useSession();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const visible = pathname === '/demo' || pathname.startsWith('/demo/') ||
    (pathname === '/workspace' && activeSession?.mode === 'demo') ||
    (pathname === '/results' && sessionResult?.session.mode === 'demo') ||
    (pathname === '/researcher/dashboard' && new URLSearchParams(search).get('source') === 'demo');
  const reset = () => { resetDemo(); navigate(DEMO_PATHS.home); setOpen(false); };
  useEffect(() => {
    if (!visible) return;
    const onKey = (event: KeyboardEvent) => {
      if (!presenterShortcutAllowed(event.target) || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key.toLowerCase() === 'x') { event.preventDefault(); reset(); return; }
      const destination = demoShortcutDestination[event.key.toLowerCase()];
      if (destination && (destination !== DEMO_PATHS.journey || sessionResult)) { event.preventDefault(); navigate(destination); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [visible, navigate, sessionResult, resetDemo]);
  if (!visible) return null;
  const actions = [
    [Home,'Demo Home','H',DEMO_PATHS.home,false], [Eye,'Quick Start','D',DEMO_PATHS.quick,false], [Sparkles,'Intervention Gallery','I',DEMO_PATHS.gallery,false], [Gauge,'Decision Inspector','A',DEMO_PATHS.inspector,false], [Route,'Recovery Journey','J',DEMO_PATHS.journey,sessionResult?.session.mode !== 'demo'], [BarChart3,'Research Dashboard','R',DEMO_PATHS.researcher,false],
  ] as const;
  return <aside className={`symposium-controller ${open?'is-open':''}`} aria-label="Demo presenter navigation"><button className="controller-toggle" type="button" aria-expanded={open} onClick={() => setOpen(value => !value)}><span>Demo navigation</span><ChevronDown/></button><div className="controller-menu" hidden={!open}>{actions.map(([Icon,label,key,path,disabled]) => <button type="button" key={label} disabled={disabled} onClick={() => { navigate(path); setOpen(false); }}><Icon/><span>{label}</span><kbd>{key}</kbd></button>)}<button type="button" className="controller-reset" onClick={reset}><RefreshCw/><span>Reset Demo</span><kbd>X</kbd></button></div></aside>;
}
