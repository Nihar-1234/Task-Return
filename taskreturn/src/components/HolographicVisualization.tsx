import { lazy, Suspense, useState } from 'react';
import { Bell, Check, RotateCcw } from 'lucide-react';

const LaptopScene = lazy(() => import('./LaptopScene'));

export default function HolographicVisualization() {
  const [continued, setContinued] = useState(false);

  return <figure className="studio-stage" aria-label="Interactive TaskReturn laptop preview">
    <div className="studio-stamp"><span className="status-light"/> Task workspace</div>
    <Suspense fallback={<div className="studio-loading" role="status">Preparing the workspace preview</div>}>
      <LaptopScene resumed={continued}/>
    </Suspense>
    <div className="studio-reminder">
      <span className="studio-reminder-symbol" aria-hidden="true">{continued ? <Check size={17}/> : <Bell size={17}/>}</span>
      <div aria-live="polite">
        <small>{continued ? 'TASK WORKSPACE' : 'THE NUDGE'}</small>
        <strong>{continued ? 'Task resumed' : 'Welcome back.'}</strong>
        <p>{continued ? 'Your reading task is ready.' : 'Continue where you left off.'}</p>
      </div>
      <button type="button" onClick={() => setContinued(value => !value)}>
        {continued ? <><RotateCcw size={13}/> Replay</> : 'Resume'}
      </button>
    </div>
    <figcaption>Interactive preview <span aria-hidden="true">/</span> Illustrative session</figcaption>
  </figure>;
}
