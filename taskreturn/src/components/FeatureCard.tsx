import type { LucideIcon } from 'lucide-react';
export default function FeatureCard({icon:Icon,title,description,purple=false}: {icon:LucideIcon;title:string;description:string;purple?:boolean}) {
  const signal:Record<string,string>={"Complete Tasks":"FOCUS WORKSPACE","Detect Distractions":"SIGNAL ANALYSIS","Receive Reminders":"ADAPTIVE NUDGES","Measure Recovery":"RETURN METRICS"};
  return <article className={`feature-card ${purple ? 'feature-purple' : ''}`}><span className="card-grid" aria-hidden="true"/><div className="feature-icon"><span className="icon-orbit"/><Icon size={29} strokeWidth={1.55}/></div><div className="feature-copy"><span className="feature-kicker"><i/>{signal[title]}</span><h3>{title}</h3><p>{description}</p></div><div className="feature-shine"/><span className="card-corner" aria-hidden="true"/></article>;
}
