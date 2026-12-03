import { Check } from 'lucide-react';

const steps = ['Session Setup', 'Task Workspace', 'Results & Feedback'];
export default function SessionProgress({ current = 0 }: { current?: number }) {
  return <div className="session-progress" aria-label={`Step ${current + 1} of 3: ${steps[current]}`}>
    {steps.map((step, index) => <div className={`progress-step ${index === current ? 'is-current' : ''} ${index < current ? 'is-complete' : ''}`} key={step}>
      <span className="progress-node">{index < current ? <Check size={13}/> : index + 1}</span><span>{step}</span>{index < steps.length - 1 && <i/>}
    </div>)}
  </div>;
}
