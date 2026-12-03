import { BookOpen, Clock3, Eye, SlidersHorizontal, Target } from 'lucide-react';
import type { ReminderTone, SessionMode, TaskType } from '../../types/session';

interface Props { mode: SessionMode; taskType: TaskType; tone: ReminderTone; goal: number; sessionNumber: number; }
export default function SessionOverview({ mode, taskType, tone, goal, sessionNumber }: Props) {
  const rows = mode === 'demo' ? [
    [Clock3, 'Session duration', 'Approximately 2–3 minutes'],
    [BookOpen, 'Task type', taskType === 'reading' ? 'Short reading passage' : 'Logical reasoning challenge'],
    [SlidersHorizontal, 'Reminder preferences', `Adaptive · ${tone}`],
    [Eye, 'Privacy and activity', 'Temporary demo activity only'],
  ] as const : [
    [Clock3, 'Session duration', '20-minute study session'],
    [BookOpen, 'Assigned task', `${taskType === 'reading' ? 'Reading' : 'Problem-solving'} · Session ${sessionNumber}`],
    [Target, 'Research task goal', `${goal} of 8 questions`],
    [Eye, 'Privacy and activity', 'Tab visibility and task actions'],
  ] as const;
  return <aside className="session-overview">
    <span className="setup-eyebrow">PREPARE YOUR SESSION</span>
    <h1>Ready for a more<br/><span>focused return?</span></h1>
    <p>Configure your experience before beginning. TaskReturn will observe task-related browser activity and help you resume your work after distractions.</p>
    <div className="clipboard-visual" aria-hidden="true">
      <div className="visual-orbit orbit-a"><i/></div><div className="visual-orbit orbit-b"><i/></div><div className="visual-orbit orbit-c"/>
      <div className="clipboard-beam"/><div className="digital-clipboard"><span className="clipboard-clip"/><div className="clipboard-target"><Target size={38}/><i/><i/></div><span className="clip-line wide"/><span className="clip-line"/><span className="clip-line short"/><div className="clip-status"><span/>SESSION READY</div></div>
      <span className="visual-particle p-one"/><span className="visual-particle p-two"/><span className="visual-particle p-three"/>
    </div>
    <div className="overview-rows">{rows.map(([Icon,label,value]) => <div className="overview-row" key={label}><span className="overview-icon"><Icon size={17}/></span><div><small>{label}</small><strong>{value}</strong></div></div>)}</div>
  </aside>;
}
