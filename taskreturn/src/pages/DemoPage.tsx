import { lazy, Suspense } from 'react';
import { ArrowUpRight, FlaskConical, Play, RefreshCw, Settings2, Orbit } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSession } from '../context/SessionContext';
import { DEMO_PATHS } from '../engine/demoMode';
import ProductHeader from '../components/ProductHeader';
import '../styles/demo.css';
import '../styles/demoProduct.css';

const RecoveryCore = lazy(() => import('../components/workspace/DemoRecoveryCore'));
const options = [
  { title: 'Customize session', detail: 'Choose a reading or logic task, reminder tone, and goal.', path: DEMO_PATHS.customize, icon: Settings2 },
  { title: 'Explore interventions', detail: 'See all four reminders and the rules behind each one.', path: DEMO_PATHS.gallery, icon: Orbit },
  { title: 'Research Dashboard', detail: 'Explore study tools using synthetic data.', path: DEMO_PATHS.researcher, icon: FlaskConical },
];

export default function DemoPage() {
  const { resetDemo } = useSession();
  return <main className="tr-demo">
    <ProductHeader context="Demo Mode"/>
    <div className="tr-demo-layout tr-content">
      <section className="tr-demo-copy">
        <p className="tr-eyebrow">Anonymous demonstration</p>
        <h1>Try a return.</h1>
        <p className="tr-lead">Read a short passage, step away, and see which reminder appears when you come back.</p>
        <div className="tr-demo-primary">
          <Link to={DEMO_PATHS.quick} className="tr-button tr-primary"><Play size={16} fill="currentColor"/> Quick Start</Link>
          <span>3 minutes · 2 questions</span>
        </div>
        <nav className="tr-demo-options" aria-label="More demo options">
          {options.map(({ title, detail, path, icon: Icon }) => <Link to={path} key={path}>
            <Icon size={22} strokeWidth={1.5}/><span><strong>{title}</strong><small>{detail}</small></span><ArrowUpRight size={16} aria-hidden="true"/>
          </Link>)}
        </nav>
        <button className="demo-reset-link" type="button" onClick={resetDemo}><RefreshCw/> Reset visitor demo</button>
      </section>
      <figure className="tr-core-stage">
        <span className="tr-eyebrow">Recovery Core</span>
        <Suspense fallback={<p className="tr-scene-loading">Preparing the Recovery Core</p>}><RecoveryCore state="idle"/></Suspense>
        <figcaption>Preview · The core changes with each reminder.</figcaption>
      </figure>
    </div>
  </main>;
}
