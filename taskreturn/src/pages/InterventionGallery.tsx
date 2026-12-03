import { lazy, Suspense } from 'react';
import { Activity, Clock3, Orbit, Target } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import ProductHeader from '../components/ProductHeader';
import { DEMO_PATHS } from '../engine/demoMode';
import type { RecoveryCoreState } from '../components/workspace/RecoveryCore';
import type { InterventionType } from '../types/intervention';
import '../styles/demo.css';
import '../styles/demoProduct.css';

const RecoveryCore = lazy(() => import('../components/workspace/DemoRecoveryCore'));
const items: Array<{ type: InterventionType; name: string; state: RecoveryCoreState; icon: typeof Orbit; explanation: string; criteria: string; circumstances: string; reminder: string }> = [
  { type:'nudge', name:'The Nudge', state:'gentle-nudge', icon:Orbit, explanation:'A calm visual pulse helps the visitor reorient without adding pressure.', criteria:'Eligible qualifying return; fixed conditions always use this intervention. In adaptive mode, no higher-priority rule applies.', circumstances:'A first qualifying distraction lasting at least five seconds.', reminder:'Welcome back! Ready to continue where you left off?' },
  { type:'time-mirror', name:'Time Mirror', state:'time-mirror', icon:Clock3, explanation:'A luminous hourglass makes elapsed absence visible without judgment.', criteria:'Current hidden period reaches thirty seconds, or at least two qualifying distractions have occurred.', circumstances:'A longer absence or a repeated departure during the same demo.', reminder:'You were away for 35 seconds. Continue when ready.' },
  { type:'self-ghost', name:'Self-Ghost', state:'self-ghost', icon:Activity, explanation:'Two trajectories show current and earlier progress at the same elapsed time.', criteria:'At least three qualifying interruptions and eligible earlier progress on the same task type.', circumstances:'In this example, the current session has one of two answers and the simulated earlier session has two.', reminder:'At this point in an earlier comparable session, two questions were complete.' },
  { type:'micro-mission', name:'Micro Mission', state:'micro-mission', icon:Target, explanation:'The core resolves into one achievable objective to reduce restart friction.', criteria:'A previous reminder is followed by at least fifteen seconds of visible inactivity and then another qualifying departure and return.', circumstances:'The visitor returns but does not act, leaves again for at least five seconds, and returns once more.', reminder:'Let’s take one small step: answer the current question.' },
];

export default function InterventionGallery() {
  const [params, setParams] = useSearchParams();
  const selected = Math.max(0, items.findIndex(item => item.type === params.get('preview')));
  const item = items[selected];
  return <main className="tr-demo tr-gallery">
    <ProductHeader context="Intervention Gallery" back={{ to: DEMO_PATHS.home, label: 'Demo options' }}/>
    <div className="tr-content">
      <header className="tr-gallery-intro"><p className="tr-eyebrow">Demo Mode · Visual previews</p><h1>How reminders change.</h1></header>
      <div className="tr-gallery-layout">
        <figure className="tr-core-stage"><span className="tr-eyebrow">{item.name}</span>
          <Suspense fallback={<p className="tr-scene-loading">Preparing preview</p>}>
            <RecoveryCore state={item.state} progress={item.type === 'self-ghost' ? { current: 1, earlier: 2, total: 2 } : undefined}/>
          </Suspense>
          <figcaption>{item.type === 'self-ghost' ? 'Cyan: current · Violet: simulated earlier session' : 'Visual preview · No activity is measured'}</figcaption>
        </figure>
        <section className="tr-gallery-details">
          <nav aria-label="Intervention previews">{items.map(({ type, name, icon: Icon }, index) =>
            <button key={type} type="button" aria-pressed={selected === index} onClick={() => setParams({ preview: type }, { replace: true, preventScrollReset: true })}><Icon size={17}/>{name}</button>
          )}</nav>
          <article key={item.type} className="tr-gallery-description" aria-live="polite">
            <h2>{item.name}</h2><p>{item.explanation}</p>
            <dl><div><dt>When it appears</dt><dd>{item.criteria}</dd></div><div><dt>Example scenario</dt><dd>{item.circumstances}</dd></div></dl>
            <blockquote>“{item.reminder}”</blockquote>
          </article>
          <details id="decision-inspector" className="tr-gallery-priority"><summary>View decision order</summary><p>The engine checks Micro Mission, Self-Ghost, Time Mirror, then The Nudge. A reminder requires an active session and a qualifying return that has yet to be handled.</p></details>
        </section>
      </div>
    </div>
  </main>;
}
