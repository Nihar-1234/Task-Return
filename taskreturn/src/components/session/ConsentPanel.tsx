import { Check, Eye, LockKeyhole, ShieldCheck } from 'lucide-react';

const points = [
  'Participation is voluntary and unrelated to academic grades.',
  'TaskReturn records when the task tab becomes hidden or visible.',
  'The study measures time away and task-related actions.',
  'No browsing history, outside content, camera footage, or raw keystrokes are collected.',
  'Browser activity provides context; it is not proof of attention.',
];
export default function ConsentPanel({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  return <section className="consent-panel" aria-labelledby="study-info-heading"><div className="consent-heading"><span className="consent-shield"><ShieldCheck size={22}/></span><div><span>PROTOTYPE STUDY INFORMATION</span><h3 id="study-info-heading">Your privacy during this session</h3></div><LockKeyhole size={17}/></div><div className="consent-points">{points.map((point,index)=><p key={point}><span>{index === 3 ? <Eye size={13}/> : <Check size={13}/>}</span>{point}</p>)}</div><label className={`consent-check ${checked ? 'is-checked' : ''}`}><input type="checkbox" checked={checked} onChange={event=>onChange(event.target.checked)}/><span className="custom-checkbox"><Check size={13}/></span><span>I have read the study information and confirm my consent to activity tracking for this session.</span></label><p className="prototype-note">Prototype only. A university-approved consent process and research safeguards are required before collection.</p></section>;
}
