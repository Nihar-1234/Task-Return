import { BookOpen, BrainCircuit, Check } from 'lucide-react';
import type { TaskType } from '../../types/session';

export default function TaskSelection({ value, onChange }: { value: TaskType; onChange: (value: TaskType) => void }) {
  const tasks = [
    { value: 'reading' as const, icon: BookOpen, title: 'Reading', text: 'Read a short passage and answer comprehension questions.' },
    { value: 'problem-solving' as const, icon: BrainCircuit, title: 'Problem-solving', text: 'Solve a short logical reasoning challenge.' },
  ];
  return <fieldset className="setup-fieldset"><legend>Choose a task</legend><div className="selection-grid task-selection">{tasks.map(({value:task,icon:Icon,title,text}) => <button type="button" className={`selection-card ${value === task ? 'is-selected' : ''}`} aria-pressed={value === task} onClick={() => onChange(task)} key={task}><span className="selection-icon"><Icon size={24}/></span><span className="selection-copy"><strong>{title}</strong><small>{text}</small></span><span className="selection-check"><Check size={13}/></span><i className="selection-glow"/></button>)}</div></fieldset>;
}
