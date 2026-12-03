import { useState } from 'react';
import { Info } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ConsentPanel from '../components/session/ConsentPanel';
import GoalSelection from '../components/session/GoalSelection';
import ReminderPreview from '../components/session/ReminderPreview';
import SessionOverview from '../components/session/SessionOverview';
import SessionProgress from '../components/session/SessionProgress';
import SessionTimeline from '../components/session/SessionTimeline';
import TaskSelection from '../components/session/TaskSelection';
import ToneSelection from '../components/session/ToneSelection';
import ProductHeader from '../components/ProductHeader';
import { useSession } from '../context/SessionContext';
import { createQuickDemoSession } from '../engine/demoMode';
import { researchRepository } from '../engine/researchRepository';
import type { ReminderMethod, ReminderTone, SessionMode, TaskType } from '../types/session';

export default function SessionSetupPage({ mode }: { mode: SessionMode }) {
  const navigate = useNavigate();
  const { beginSession } = useSession();
  const demo = mode === 'demo';
  const [taskType, setTaskType] = useState<TaskType>('reading');
  const [demoGoal, setDemoGoal] = useState(2);
  const [minutes, setMinutes] = useState(3);
  const [method, setMethod] = useState<ReminderMethod>('adaptive');
  const [tone, setTone] = useState<ReminderTone>('encouraging');
  const [participantCode, setParticipantCode] = useState('');
  const [consent, setConsent] = useState(false);
  const assignment = demo ? undefined : researchRepository.next(participantCode);

  function submit() {
    if (demo) {
      beginSession({
        ...createQuickDemoSession(), taskType, taskForm: `demo-${taskType}`,
        reminderMethod: method, reminderTone: tone, completionGoal: demoGoal, sessionDurationMinutes: minutes,
      });
    } else {
      if (!consent || !assignment) return;
      beginSession({
        sessionId: assignment.id, mode: 'research', participantCode: participantCode.trim().toUpperCase(),
        sessionNumber: assignment.number, assignedCondition: assignment.condition, taskType: assignment.taskType,
        taskForm: assignment.form, reminderMethod: assignment.method, reminderTone: tone, completionGoal: 8,
        totalQuestions: 8, sessionDurationMinutes: 20, consentStatus: consent, createdAt: new Date().toISOString(),
      });
    }
    navigate('/workspace');
  }

  return <div className={`setup-page setup-${mode}`}>
    <ProductHeader context={demo ? 'Demo Mode' : 'Research Mode'} back={{ to: demo ? '/demo' : '/', label: demo ? 'Demo options' : 'Home' }}/>
    <main className="setup-main page-width">
      <SessionProgress/>
      <div className="setup-layout">
        <SessionOverview mode={mode} taskType={demo ? taskType : assignment?.taskType ?? 'reading'} tone={tone}
          goal={demo ? demoGoal : 8} sessionNumber={assignment?.number} method={method} minutes={minutes} form={assignment?.form}/>
        <section className="configuration-panel" aria-labelledby="setup-heading">
          <p className="tr-eyebrow">{demo ? 'Demo settings' : 'Prototype assignment'}</p>
          <h2 id="setup-heading">{demo ? 'Customize session' : 'Prepare your research session'}</h2>
          <p className="config-intro">{demo ? 'Set the task, reminder method, and time limit.' : 'Check your assigned session and review the study information before beginning.'}</p>
          {demo ? <>
            <TaskSelection value={taskType} onChange={setTaskType}/>
            <div className="config-split"><GoalSelection value={demoGoal} max={2} onChange={setDemoGoal}/><ToneSelection value={tone} onChange={setTone}/></div>
            <div className="tr-demo-config">
              <label>Reminder method<select value={method} onChange={event => setMethod(event.target.value as ReminderMethod)}><option value="adaptive">Adaptive</option><option value="fixed">Fixed</option></select></label>
              <label>Time limit<select value={minutes} onChange={event => setMinutes(Number(event.target.value))}><option value={2}>2 minutes</option><option value={3}>3 minutes</option></select></label>
            </div>
            <ReminderPreview tone={tone}/>
            <div className="demo-notice"><Info size={17}/><p><strong>Temporary tab visibility monitoring</strong>Once you start, the demo records when the task tab becomes hidden or visible. This activity stays in the anonymous demo.</p></div>
          </> : <>
            <div className="participant-field">
              <label htmlFor="participant-code">Assigned participant code</label>
              <div className="input-shell"><input id="participant-code" value={participantCode}
                onChange={event => setParticipantCode(event.target.value.replace(/[^a-zA-Z0-9-]/g, '').slice(0, 12))}
                placeholder="ST001" autoComplete="off" aria-describedby="participant-help"/></div>
              <small id="participant-help">Use a fictitious participant code assigned in the research prototype.</small>
            </div>
            <div className="assignment-panel" aria-live="polite"><div>
              <strong>{assignment ? `Session ${assignment.number} is ready` : 'No eligible session for this code'}</strong>
              <small>{assignment ? `Assigned form: ${assignment.form}` : 'Availability depends on the session schedule, required breaks, and study day.'}</small>
            </div></div>
            <SessionTimeline/>
            <ConsentPanel checked={consent} onChange={setConsent}/>
          </>}
          <button type="button" className="begin-session" disabled={!demo && (!assignment || !consent)} onClick={submit}>
            {demo ? 'Agree and begin demo' : 'Begin research session'}
          </button>
          {!demo && <p className="research-prototype-footer">Prototype for fictitious participant codes. Real data collection requires approved consent, access controls, and secure storage.</p>}
        </section>
      </div>
    </main>
  </div>;
}
