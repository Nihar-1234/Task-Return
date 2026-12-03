import { lazy, Suspense } from 'react';
import { BarChart3, Play, RefreshCw, Settings2, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useSession } from '../context/SessionContext';
import { DEMO_PATHS } from '../engine/demoMode';
import '../styles/demo.css';

const RecoveryCore = lazy(() => import('../components/workspace/RecoveryCore'));

export default function DemoPage() {
  const { resetDemo } = useSession();
  const navigate = useNavigate();
  const reset = () => { resetDemo(); navigate(DEMO_PATHS.home); };
  return <main className="symposium-page demo-hub">
    <div className="symposium-ambient" aria-hidden="true"><i/><i/><i/></div>
    <header className="symposium-header"><Link to="/" className="symposium-brand"><span>◈</span><strong>TaskReturn</strong></Link><div><i/>DEMO MODE · ANONYMOUS SESSION</div></header>
    <section className="symposium-hero">
      <div className="symposium-copy"><span className="symposium-kicker"><Sparkles size={16}/> INTERACTIVE DEMONSTRATION</span><h1>Choose how you want to experience TaskReturn.</h1><p>Begin immediately, customize a short session, explore the adaptive interventions, or inspect the synthetic research platform.</p>
        <div className="symposium-actions">
          <Link className="symposium-action primary" to={DEMO_PATHS.quick}><Play/><span><b>Quick Start</b><small>Anonymous · one click · three minutes</small></span></Link>
          <Link className="symposium-action" to={DEMO_PATHS.customize}><Settings2/><span><b>Customize Session</b><small>Choose task type, tone, and demo goal</small></span></Link>
          <Link className="symposium-action" to={DEMO_PATHS.gallery}><Sparkles/><span><b>Explore Interventions</b><small>Four procedural 3D transformations</small></span></Link>
          <Link className="symposium-action" to={DEMO_PATHS.researcher}><BarChart3/><span><b>Researcher Command Center</b><small>Synthetic showcase data only</small></span></Link>
        </div>
        <button className="demo-reset-link" type="button" onClick={reset}><RefreshCw/>Reset visitor demo</button>
      </div>
      <div className="symposium-core" aria-label="TaskReturn Recovery Core preview"><div className="symposium-core-ring"/><Suspense fallback={<div className="symposium-core-fallback"/>}><RecoveryCore state="idle"/></Suspense><div className="symposium-core-caption"><span>TR–DEMO</span><i/><span>LIVE PROCEDURAL CORE</span></div></div>
    </section>
    <section className="symposium-trust"><article><strong>Anonymous by design</strong><p>No name, email, participant code, backend, or research record.</p></article><article><strong>Genuine visibility events</strong><p>The live demo responds only when you actually leave and return.</p></article><article><strong>Offline-ready presentation</strong><p>Every required visual and dependency is bundled locally.</p></article></section>
  </main>;
}
