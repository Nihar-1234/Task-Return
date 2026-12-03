import { Bell } from 'lucide-react';
import type { ReminderTone } from '../../types/session';
import { toneExamples } from './ToneSelection';

export default function ReminderPreview({ tone }: { tone: ReminderTone }) {
  return <div className="reminder-preview"><div className="preview-heading"><span><Bell size={15}/> Reminder preview</span></div>
    <p key={tone} className="preview-message route-enter" aria-live="polite">{toneExamples[tone]}</p>
  </div>;
}
