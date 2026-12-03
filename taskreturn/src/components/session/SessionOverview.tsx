import { BookOpen, Clock3, Eye, SlidersHorizontal, Target } from 'lucide-react';
import type { ReminderMethod, ReminderTone, SessionMode, TaskType } from '../../types/session';

interface Props { mode: SessionMode; taskType: TaskType; tone: ReminderTone; goal: number; sessionNumber?: number; method: ReminderMethod; minutes: number; form?: string }
export default function SessionOverview({ mode, taskType, tone, goal, sessionNumber, method, minutes, form }: Props) {
  const rows = mode === 'demo' ? [
    [Clock3, 'Session duration', `Up to ${minutes} minutes`],
    [BookOpen, 'Task type', taskType === 'reading' ? 'Short reading passage' : 'Logical reasoning challenge'],
    [SlidersHorizontal, 'Reminder preferences', `${method === 'fixed' ? 'Fixed' : 'Adaptive'} · ${tone}`],
    [Eye, 'Privacy and activity', 'Temporary demo activity only'],
  ] as const : [
    [Clock3, 'Session duration', '20-minute study session'],
    [BookOpen, 'Assigned task', sessionNumber ? `${taskType === 'reading' ? 'Reading' : 'Problem-solving'} · ${form}` : 'Awaiting an assigned code'],
    [Target, 'Research task goal', `${goal} of 8 questions`],
    [Eye, 'Privacy and activity', 'Tab visibility and task actions'],
  ] as const;
  return <aside className="session-overview">
    <span className="tr-eyebrow">{mode === 'demo' ? 'Demo Mode' : 'Research Mode'}</span>
    <h1>{mode === 'demo' ? 'Set up your demo.' : 'Your assigned session.'}</h1>
    <p>{mode === 'demo' ? 'Choose a task and reminder tone. Review the settings here before you begin.' : 'Enter your assigned code to retrieve the task and reminder settings for this session.'}</p>
    <div className="overview-rows">{rows.map(([Icon,label,value]) => <div className="overview-row" key={label}><span className="overview-icon"><Icon size={17}/></span><div><small>{label}</small><strong>{value}</strong></div></div>)}</div>
  </aside>;
}
