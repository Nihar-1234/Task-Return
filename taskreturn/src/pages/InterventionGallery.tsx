import { lazy, Suspense, useState } from 'react';
import { Activity, Clock3, Orbit, Sparkles, Target } from 'lucide-react';
import type { RecoveryCoreState } from '../components/workspace/RecoveryCore';
import type { InterventionType } from '../types/intervention';
import '../styles/demo.css';

const RecoveryCore = lazy(() => import('../components/workspace/RecoveryCore'));
const items: Array<{ type: InterventionType; name: string; state: RecoveryCoreState; icon: typeof Orbit; explanation: string; criteria: string; circumstances: string; reminder: string }> = [
  { type:'nudge', name:'The Nudge', state:'gentle-nudge', icon:Orbit, explanation:'A calm visual pulse helps the visitor reorient without adding pressure.', criteria:'Eligible qualifying return; fixed conditions always use this intervention. In adaptive mode, no higher-priority rule applies.', circumstances:'A first qualifying distraction lasting at least five seconds.', reminder:'Welcome back! Ready to continue where you left off?' },
  { type:'time-mirror', name:'Time Mirror', state:'time-mirror', icon:Clock3, explanation:'A luminous hourglass makes elapsed absence visible without judgment.', criteria:'Current hidden period reaches thirty seconds, or at least two qualifying distractions have occurred.', circumstances:'A longer absence or a repeated departure during the same demo.', reminder:'You were away for 35 seconds. Continue when ready.' },
  { type:'self-ghost', name:'Self-Ghost', state:'self-ghost', icon:Activity, explanation:'Two trajectories compare current progress with a clearly identified earlier session.', criteria:'At least three qualifying distractions plus eligible earlier progress from the same task type at equivalent elapsed time.', circumstances:'Gallery preview uses labeled simulated earlier-session history; live comparisons use eligible completed history only.', reminder:'At this point in an earlier comparable session, 3 questions were complete.' },
  { type:'micro-mission', name:'Micro Mission', state:'micro-mission', icon:Target, explanation:'The core resolves into one achievable objective to reduce restart friction.', criteria:'A previous reminder is followed by at least fifteen seconds of visible inactivity and then another qualifying departure and return.', circumstances:'The visitor returns but does not act, leaves again for at least five seconds, and returns once more.', reminder:'Let’s take one small step: answer the current question.' },
];

export default function InterventionGallery() {
  const [selected, setSelected] = useState(0);
  const item = items[selected];
  return <main className="gallery-page"><header><span className="symposium-kicker"><Sparkles size={16}/> VISUAL PREVIEW · NO SESSION MEASUREMENTS</span><h1>Adaptive Intervention Gallery</h1><p>One live Recovery Core, four deterministic transformations. Switching previews never changes genuine activity or research records.</p></header>
    <div className="gallery-layout"><section className="gallery-stage"><div className="gallery-core-label">{item.name.toUpperCase()}</div><Suspense fallback={<div className="symposium-core-fallback"/>}><RecoveryCore state={item.state}/></Suspense><div className="gallery-preview-badge">VISUAL PREVIEW</div></section>
      <aside className="gallery-details"><nav aria-label="Intervention previews">{items.map((candidate, index) => { const Icon=candidate.icon; return <button key={candidate.type} type="button" aria-pressed={selected===index} onClick={() => setSelected(index)}><Icon/><span>{candidate.name}</span></button>; })}</nav>
        <article><h2>{item.name}</h2><p>{item.explanation}</p><dl><div><dt>Actual decision criteria</dt><dd>{item.criteria}</dd></div><div><dt>Behavioral circumstances</dt><dd>{item.circumstances}</dd></div><div><dt>Example reminder</dt><dd>“{item.reminder}”</dd></div></dl></article>
        <section id="decision-inspector" className="gallery-inspector"><strong>Adaptive Decision Inspector</strong><p>Priority: Micro Mission → Self-Ghost → Time Mirror → The Nudge. Eligibility still requires a genuine visible return, an individual hidden period of at least five seconds, an active timer, and a return that has not already been handled.</p></section>
      </aside></div>
  </main>;
}
