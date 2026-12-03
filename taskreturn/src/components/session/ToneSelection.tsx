import { Check, Scale, Sprout } from 'lucide-react';
import type { ReminderTone } from '../../types/session';

export const toneExamples: Record<ReminderTone,string> = {
  encouraging: "Welcome back! You’re making progress. Ready to continue?",
  neutral: 'You have returned to the task. Continue when ready.',
};

export default function ToneSelection({ value, onChange }: { value: ReminderTone; onChange: (value: ReminderTone) => void }) {
  const tones = [
    {value:'encouraging' as const,icon:Sprout,title:'Encouraging',text:'Supportive and positive reminders.'},
    {value:'neutral' as const,icon:Scale,title:'Neutral',text:'Simple and direct reminders.'},
  ];
  return <fieldset className="setup-fieldset"><legend>Reminder tone</legend><div className="selection-grid tone-selection">{tones.map(({value:tone,icon:Icon,title,text})=><button type="button" key={tone} className={`selection-card compact ${value === tone ? 'is-selected' : ''}`} aria-pressed={value === tone} onClick={()=>onChange(tone)}><span className="selection-icon"><Icon size={20}/></span><span className="selection-copy"><strong>{title}</strong><small>{text}</small></span><span className="selection-check"><Check size={12}/></span></button>)}</div></fieldset>;
}
