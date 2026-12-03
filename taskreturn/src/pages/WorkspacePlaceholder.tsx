import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, CircleDot, EyeOff, Flag, FlaskConical, Gauge, Layers3, RotateCcw, Sparkles, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import RecoveryCore from '../components/workspace/RecoveryCore';
import type { RecoveryCoreState } from '../components/workspace/RecoveryCore';
import { demoLogicQuestions, demoReadingTask } from '../data/workspaceTasks';
import { getResearchTaskMaterial } from '../data/researchTaskMaterials';
import { useSession } from '../context/SessionContext';
import { decideIntervention } from '../engine/interventionEngine';
import { evaluateSimulation, interventionPreset, validateSimulation, type SimulatorInput } from '../engine/interventionSimulation';
import { researchRepository, TASK_SECONDS, type Submission } from '../engine/researchRepository';
import type { InterventionDecision, InterventionRecord, InterventionType, PreviousReminderOutcome } from '../types/intervention';
import type { SessionResultEvent } from '../types/results';
import { CleanupRegistry } from '../engine/demoMode';
import Logo from '../components/Logo';
import { formatDuration } from '../utils/resultsMetrics';
import { interventionName } from '../utils/interventionName';
import '../styles/demo.css';
import '../styles/demoProduct.css';

const DemoRecoveryCore = lazy(() => import('../components/workspace/DemoRecoveryCore'));

type EventKind = 'system' | 'activity' | 'intervention' | 'answer';
interface ActivityEvent extends SessionResultEvent { kind: EventKind }
const formatTime = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(Math.max(0, seconds % 60)).padStart(2, '0')}`;
const passageScrollKeys = new Set(['ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown', ' ']);
const previewSequence: InterventionType[] = ['nudge', 'time-mirror', 'self-ghost', 'micro-mission'];

export default function WorkspacePlaceholder() {
  const { activeSession, finalizeSession, resetDemo } = useSession();
  const navigate = useNavigate();
  const startedAt = useRef(Date.now());
  const hiddenAt = useRef<number | null>(null);
  const awaitingRecovery = useRef<{ id: string; time: number } | null>(null);
  const [now, setNow] = useState(Date.now());
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState<Record<number, number>>({});
  const [coreState, setCoreState] = useState<RecoveryCoreState>('task-active');
  const [reminder, setReminder] = useState(false);
  const [decision, setDecision] = useState<InterventionDecision | null>(null);
  const [decisionContext, setDecisionContext] = useState<{ interruptions: number; seconds: number; prior: string; history: string; submitted: number }>();
  const livePresentation = useRef<{ state: RecoveryCoreState; reminder: boolean; decision: typeof decision; context: typeof decisionContext } | null>(null);
  const [interventionRecords, setInterventionRecords] = useState<InterventionRecord[]>([]);
  const qualifyingDistractions = useRef(0);
  const deliveredReturnEvents = useRef<string[]>([]);
  const previousReminder = useRef<PreviousReminderOutcome | undefined>(undefined);
  const visibleSinceReminder = useRef<number | null>(null);
  const visibleReminderMilliseconds = useRef(0);
  const recoverySettle = useRef<number | undefined>(undefined);
  const passageScrollIntent = useRef(0);
  const finalized = useRef(false);
  const submissions = useRef<Submission[]>([]);
  const finishAtDeadline = useRef<() => void>(() => {});
  const [inspector, setInspector] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [simulatorOpen, setSimulatorOpen] = useState(false);
  const [simulation, setSimulation] = useState<SimulatorInput>(() => interventionPreset('nudge', 0));
  const [simulationError, setSimulationError] = useState<string | null>(null);
  const [simulationActive, setSimulationActive] = useState(false);
  const [events, setEvents] = useState<ActivityEvent[]>([{ id: crypto.randomUUID(), label: 'Session started', detail: 'Task workspace initialized', time: Date.now(), elapsedSeconds: 0, kind: 'system' }]);
  const researchMaterial = activeSession?.mode === 'research' ? getResearchTaskMaterial(activeSession.taskForm) : undefined;
  const questions = researchMaterial?.questions ?? (activeSession?.taskType === 'problem-solving' ? demoLogicQuestions : demoReadingTask.questions);
  const activePassage = activeSession?.taskType === 'reading' && researchMaterial
    ? researchMaterial.passages?.find(passage => passage.id === researchMaterial.questions[questionIndex]?.passageId)
    : undefined;
  const elapsed = Math.floor((now - startedAt.current) / 1000);
  const taskSeconds = activeSession?.mode === 'research' ? TASK_SECONDS : (activeSession?.sessionDurationMinutes ?? 3) * 60;
  const remaining = Math.max(0, taskSeconds - elapsed);
  useEffect(() => {
    if (activeSession && remaining === 0) finishAtDeadline.current();
  }, [activeSession, remaining]);
  const addEvent = (label: string, detail: string, kind: EventKind, simulated = false, metadata: Partial<Pick<ActivityEvent, 'id' | 'durationSeconds' | 'interventionId' | 'interventionType'>> = {}) => {
    const time = Date.now();
    const event = { id: crypto.randomUUID(), label, detail, time, elapsedSeconds: (time - startedAt.current) / 1000, kind, simulated, ...metadata };
    setEvents(previous => [...previous, event]);
  };

  useEffect(() => {
    const cleanup = new CleanupRegistry();
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    cleanup.add(() => clearInterval(timer));
    cleanup.add(() => clearTimeout(recoverySettle.current));
    return () => cleanup.flush();
  }, []);
  useEffect(() => {
    if (!activeSession) return;
    const onVisibility = () => {
      if (Date.now() - startedAt.current >= taskSeconds * 1000) return;
      if (document.hidden) {
        if (hiddenAt.current !== null) return;
        passageScrollIntent.current = 0;
        if (previousReminder.current && !previousReminder.current.firstTaskActionAt && visibleSinceReminder.current !== null) {
          visibleReminderMilliseconds.current += Date.now() - visibleSinceReminder.current;
          visibleSinceReminder.current = null;
          if (visibleReminderMilliseconds.current >= 15_000) previousReminder.current = { ...previousReminder.current, visibleInactivityMet: true, subsequentlyLeft: true };
        }
        hiddenAt.current = Date.now(); setCoreState('tab-hidden'); addEvent('Tab hidden', 'Browser visibility changed', 'activity');
      } else if (hiddenAt.current !== null) {
        const returnedAt = Date.now();
        const duration = returnedAt - hiddenAt.current; hiddenAt.current = null;
        clearTimeout(recoverySettle.current);
        if (previousReminder.current && !previousReminder.current.firstTaskActionAt) visibleSinceReminder.current = returnedAt;
        const returnEventId = crypto.randomUUID();
        addEvent('Tab returned', `Away for ${(duration / 1000).toFixed(1)} seconds`, 'activity', false, { id: returnEventId, durationSeconds: duration / 1000 });
        const inputs = {
          mode: activeSession.mode, reminderMethod: activeSession.reminderMethod, reminderTone: activeSession.reminderTone,
          sessionStartedAt: startedAt.current, now: returnedAt, returnedToTask: true, returnEventId,
          interruptionSeconds: duration / 1000, qualifyingDistractionCount: qualifyingDistractions.current + (duration >= 5000 ? 1 : 0),
          reminderEnabled: true, deliveredReturnEventIds: deliveredReturnEvents.current, previousReminder: previousReminder.current,
          earlierSessions: researchRepository.read(activeSession.mode === 'research' ? 'research' : 'demo').sessions
            .filter(record => (activeSession.mode === 'demo' || record.code === activeSession.participantCode) && record.id !== activeSession.sessionId &&
              record.taskType === activeSession.taskType && record.status === 'completed' && record.result)
            .map(record => ({ sessionId: record.id, taskType: record.taskType, elapsedSeconds: record.result!.durationSeconds,
              submittedQuestions: new Set(record.submissions.filter(submission => submission.elapsedSeconds <= (returnedAt - startedAt.current) / 1000).map(submission => submission.questionId)).size,
              recordedAt: record.result!.endedAt })), taskType: activeSession.taskType, completionGoal: activeSession.completionGoal,
          submittedQuestions: Object.keys(submitted).length, totalQuestions: questions.length,
          remainingSessionSeconds: Math.max(0, taskSeconds - Math.floor((returnedAt - startedAt.current) / 1000)),
        };
        const result = decideIntervention(inputs);
        livePresentation.current = null;
        setSimulationActive(false);
        setDecisionContext({
          interruptions: inputs.qualifyingDistractionCount, seconds: inputs.interruptionSeconds,
          submitted: inputs.submittedQuestions,
          prior: inputs.previousReminder?.firstTaskActionAt ? 'Task resumed' : inputs.previousReminder?.visibleInactivityMet ? 'At least 15 seconds of visible inactivity' : inputs.previousReminder ? 'Under 15 seconds of visible inactivity' : 'No earlier reminder',
          history: result.comparison ? `${result.comparison.submittedQuestions} earlier submissions at the same time` : inputs.earlierSessions.some(session => session.elapsedSeconds >= (returnedAt - startedAt.current) / 1000) ? 'Comparable session available' : 'No eligible comparison',
        });
        setDecision(result);
        if (duration >= 5000) qualifyingDistractions.current += 1;
        if (result.type) {
          deliveredReturnEvents.current.push(returnEventId); const interventionId = crypto.randomUUID(); const deliveredAt = returnedAt; awaitingRecovery.current = { id: interventionId, time: returnedAt }; visibleSinceReminder.current = returnedAt; visibleReminderMilliseconds.current = 0; previousReminder.current = { deliveredAt: returnedAt, visibleInactivityMet: false, subsequentlyLeft: false };
          setReminder(true); setCoreState(result.type === 'nudge' ? 'gentle-nudge' : result.type); addEvent('Reminder displayed', result.reason, 'intervention', false, { interventionId, interventionType: result.type });
          setInterventionRecords(previous => [...previous, { interventionId, sessionId: activeSession.sessionId, returnEventId, type: result.type!, method: activeSession.reminderMethod, tone: activeSession.reminderTone, deliveredAt, decisionReason: result.reason, interruptionSeconds: duration / 1000, qualifyingDistractionCount: qualifyingDistractions.current, simulated: false }]);
        } else {
          setReminder(false);
          setCoreState('task-active');
        }
      }
    };
    const cleanup = new CleanupRegistry();
    document.addEventListener('visibilitychange', onVisibility);
    cleanup.add(() => document.removeEventListener('visibilitychange', onVisibility));
    return () => cleanup.flush();
  }, [activeSession, questions.length, submitted, taskSeconds]);

  const genuineTaskAction = () => {
    if (document.hidden || Date.now() - startedAt.current >= taskSeconds * 1000) return;
    if (awaitingRecovery.current !== null) {
      const { id, time } = awaitingRecovery.current;
      const firstTaskActionAt = Date.now();
      const seconds = (firstTaskActionAt - time) / 1000;
      awaitingRecovery.current = null;
      if (livePresentation.current) {
        livePresentation.current.state = 'task-active';
        livePresentation.current.reminder = false;
      } else {
        setCoreState('recovered');
        if (activeSession?.mode === 'demo') setReminder(false);
        recoverySettle.current = window.setTimeout(() => setCoreState('task-active'), 1800);
      }
      const visibleInactivityMet = visibleReminderMilliseconds.current + (visibleSinceReminder.current === null ? 0 : firstTaskActionAt - visibleSinceReminder.current) >= 15_000;
      if (previousReminder.current) previousReminder.current = { ...previousReminder.current, firstTaskActionAt, visibleInactivityMet };
      const subsequentlyLeft = previousReminder.current?.subsequentlyLeft;
      setInterventionRecords(previous => previous.map(record => record.interventionId === id ? { ...record, firstTaskActionAt, recoverySeconds: seconds, visibleInactivityMet, subsequentlyLeft } : record));
      addEvent('Task resumed', 'First task action after the reminder', 'activity', false, { durationSeconds: seconds, interventionId: id });
    }
  };

  if (!activeSession) return <div className="workspace-empty"><div className="workspace-empty-mark"><Layers3/></div><span>NO ACTIVE SESSION</span><h1>Build your session first.</h1><p>The spatial workspace uses the task, goal, and reminder tone selected during setup.</p><Link className="button button-primary" to="/demo"><ArrowLeft size={17}/>Open Session Setup</Link></div>;
  const question = questions[questionIndex];
  const completion = Object.keys(submitted).length;
  const accuracy = Object.entries(submitted).filter(([index, answer]) => questions[Number(index)]?.correctIndex === answer).length;
  const selectAnswer = (index: number) => { setSelected(index); genuineTaskAction(); };
  const submitAnswer = () => {
    if (selected === null) return;
    if (Date.now() - startedAt.current >= taskSeconds * 1000) return;
    genuineTaskAction();
    submissions.current.push({ questionId: question.id, elapsedSeconds: (Date.now() - startedAt.current) / 1000, correct: selected === question.correctIndex });
    setSubmitted(previous => ({ ...previous, [questionIndex]: selected })); addEvent('Answer submitted', `Question ${questionIndex + 1} recorded`, 'answer');
    if (completion + (submitted[questionIndex] === undefined ? 1 : 0) >= questions.length) {
      if (livePresentation.current) livePresentation.current.state = 'session-completed';
      else setCoreState('session-completed');
      addEvent('Task completed', 'All questions submitted', 'system');
    }
    else { setQuestionIndex(index => index + 1); setSelected(submitted[questionIndex + 1] ?? null); }
  };
  const runSimulation = (input: SimulatorInput) => {
    const error = validateSimulation(input, questions.length);
    setSimulationError(error);
    if (error) return;
    clearTimeout(recoverySettle.current);
    livePresentation.current ??= { state: coreState === 'recovered' ? 'task-active' : coreState, reminder, decision, context: decisionContext };
    const result = evaluateSimulation(input, {
      reminderTone: activeSession.reminderTone,
      taskType: activeSession.taskType, completionGoal: activeSession.completionGoal,
      totalQuestions: questions.length, remainingSessionSeconds: remaining,
    });
    setDecision(result); setSimulationActive(true); setReminder(Boolean(result.type)); setCoreState(result.type ? result.type === 'nudge' ? 'gentle-nudge' : result.type : 'task-active');
    setDecisionContext({
      interruptions: input.distractions, seconds: input.awaySeconds, submitted: input.submitted,
      prior: input.visibleInactivity ? 'Simulated visible inactivity' : 'No simulated 15-second interval',
      history: input.history ? `${input.previousProgress} simulated earlier submissions` : 'No simulated comparison',
    });
    addEvent('Simulation evaluated', result.type ? `${result.type} · ${result.reason}` : 'No intervention · eligibility failed', 'intervention', true);
  };
  const returnToLive = () => {
    setSimulationError(null); setSimulationActive(false);
    const live = livePresentation.current;
    if (!live) return;
    setDecision(live.decision); setDecisionContext(live.context); setReminder(live.reminder); setCoreState(live.state);
    livePresentation.current = null;
  };
  const resetSimulation = () => { setSimulation(interventionPreset('nudge', questions.length)); returnToLive(); };
  const applyPreset = (type: InterventionType) => {
    const input = interventionPreset(type, questions.length);
    setSimulation(input);
    runSimulation(input);
  };
  const simulateReturn = () => {
    const current = simulationActive && decision?.type ? previewSequence.indexOf(decision.type) : -1;
    applyPreset(previewSequence[(current + 1) % previewSequence.length]);
  };
  const reset = () => { resetDemo(); navigate('/demo'); };
  const endSession = (deadline = false) => {
    if (finalized.current) return;
    finalized.current = true;
    const endedAt = Math.min(Date.now(), startedAt.current + taskSeconds * 1000);
    const durationSeconds = (endedAt - startedAt.current) / 1000;
    const finalEvents: ActivityEvent[] = [...events.filter(event => event.time <= endedAt), {
      id: crypto.randomUUID(), label: 'Session ended', detail: deadline ? 'Task period complete' : 'Ended manually',
      time: endedAt, elapsedSeconds: durationSeconds, kind: 'system',
    }];
    const result = { session: activeSession, startedAt: startedAt.current, endedAt, durationSeconds, events: finalEvents,
      submittedQuestions: completion, totalQuestions: questions.length, correctAnswers: accuracy,
      goalReached: completion >= activeSession.completionGoal, interventionRecords,
      simulatedEvents: finalEvents.filter(event => event.simulated).length,
      submissions: submissions.current.filter(submission => submission.elapsedSeconds <= durationSeconds) };
    if (researchRepository.record(result)) finalizeSession(result);
    navigate('/results');
  };
  finishAtDeadline.current = () => endSession(true);

  return <div className={`spatial-workspace mode-${activeSession.mode}`}>
    <div className="workspace-atmosphere" aria-hidden="true"><i/><i/><i/></div>
    <header className="workspace-header">
      <Link to="/" className="workspace-brand" aria-label="TaskReturn home"><Logo compact/></Link>
      <div className="header-session"><small>SESSION MODE</small><strong>{activeSession.mode === 'demo' ? 'Demo Mode' : `Research Session ${activeSession.sessionNumber}`}</strong></div>
      <div className="header-metric"><small>SESSION TIMER</small><strong>{formatTime(remaining)}</strong></div>
      <div className="header-metric"><small>QUESTION PROGRESS</small><strong>Q{Math.min(questionIndex + 1, questions.length)}/{questions.length}</strong></div>
      <button className="end-session" onClick={() => endSession()}>End Session</button>
    </header>
    <main className="spatial-main">
      <section className="task-deck" aria-label="Task workspace">
        <div className="task-deck-top"><span><BookOpen size={15}/>{activeSession.taskType === 'reading' ? 'Reading task' : 'Problem-solving task'}</span><div><i className="active-dot"/>Session active</div></div>
        <div className="task-grid">
          <article className="passage-panel" tabIndex={0}
            onWheel={() => { passageScrollIntent.current = performance.now() + 250; }}
            onTouchMove={() => { passageScrollIntent.current = performance.now() + 250; }}
            onPointerMove={event => {
              if (event.pointerType === 'mouse' && event.buttons === 1 && event.clientX >= event.currentTarget.getBoundingClientRect().right - 15) passageScrollIntent.current = performance.now() + 250;
            }}
            onKeyDown={event => {
              if (event.target === event.currentTarget && passageScrollKeys.has(event.key)) passageScrollIntent.current = performance.now() + 250;
            }}
            onScroll={event => {
              if (event.target === event.currentTarget && performance.now() < passageScrollIntent.current) genuineTaskAction();
            }}>
            {activeSession.taskType === 'reading' ? <><div className="passage-meta"><span>{activePassage?.eyebrow ?? demoReadingTask.eyebrow}</span><span>{activeSession.mode === 'research' ? 'RESEARCH FORM' : demoReadingTask.readTime}</span></div><h1>{activePassage?.title ?? demoReadingTask.title}</h1>{(activePassage?.paragraphs ?? demoReadingTask.paragraphs).map(paragraph => <p key={paragraph}>{paragraph}</p>)}<div className="passage-foot"><Sparkles size={14}/><span>{activeSession.mode === 'research' ? `${researchMaterial?.title} · ${researchMaterial?.version}` : 'Original demonstration material'}</span></div></> : <LogicCanvas active={questionIndex}/>} 
          </article>
          <section className="question-panel">
            <div className="question-index"><span>QUESTION {String(questionIndex + 1).padStart(2, '0')}</span><span>{activeSession.taskType === 'reading' ? 'COMPREHENSION' : 'LOGIC SEQUENCE'}</span></div>
            <h2>{question.prompt}</h2>
            <div className="answer-list" role="radiogroup" aria-label="Answer choices">{question.choices.map((choice, index) => <button key={choice} role="radio" aria-checked={selected === index} className={selected === index ? 'answer-card is-selected' : 'answer-card'} onClick={() => selectAnswer(index)}><span>{String.fromCharCode(65 + index)}</span><strong>{choice}</strong>{selected === index && <Check size={16}/>}</button>)}</div>
            <div className="question-actions"><button disabled={questionIndex === 0} onClick={() => { setQuestionIndex(index => index - 1); setSelected(submitted[questionIndex - 1] ?? null); }}><ArrowLeft size={15}/> Previous</button><button className="submit-answer" disabled={selected === null} onClick={submitAnswer}>{submitted[questionIndex] !== undefined ? 'Update answer' : 'Submit answer'}<ArrowRight size={15}/></button></div>
          </section>
        </div>
      </section>
      <aside className={`recovery-region${activeSession.mode === 'research' && reminder && decision?.type ? ' research-return-active' : ''}`}>
        <div className="recovery-heading"><div><span>Recovery Core</span></div><div className={`core-state state-${coreState}`}><i/>{coreState.replaceAll('-', ' ')}</div></div>
        <div className="core-stage">{activeSession.mode === 'research' ? <>
          <div className="core-horizon"/><RecoveryCore state={coreState}/><div className="core-label"><span>TR-03</span><i/><span>REACTIVE CORE</span></div>
        </> : <Suspense fallback={<p className="tr-scene-loading">Preparing the Recovery Core</p>}>
          <DemoRecoveryCore state={coreState} progress={decision?.comparison ? { current: decisionContext?.submitted ?? completion, earlier: decision.comparison.submittedQuestions, total: questions.length } : undefined}/>
        </Suspense>}</div>
        {activeSession.mode === 'research' && reminder && decision?.type && <div className="return-reminder"><button aria-label="Dismiss reminder" onClick={() => { setReminder(false); addEvent('Reminder dismissed', 'Dismissal not counted as recovery', 'intervention', simulationActive); }}><X size={14}/></button><span><Sparkles size={14}/></span><div><small>{decision.type.replace('-', ' ').toUpperCase()}</small><strong>{decision.type === 'time-mirror' ? `You were away for ${Math.round(decision.checks.find(check => check.label === 'Minimum interruption')?.detail.match(/[\d.]+/)?.[0] ? Number(decision.checks.find(check => check.label === 'Minimum interruption')?.detail.match(/[\d.]+/)?.[0]) : 0)} seconds.` : decision.type === 'micro-mission' ? "Let's take one small step." : decision.type === 'self-ghost' ? 'A clear path back to your previous progress.' : activeSession.reminderTone === 'encouraging' ? 'Welcome back!' : 'You have returned to the task.'}</strong><p>{decision.type === 'micro-mission' ? `${decision.challenge ?? 'Continue your next task.'}.` : decision.type === 'self-ghost' && decision.comparison ? `Previous session: ${decision.comparison.submittedQuestions} questions at this point.` : activeSession.reminderTone === 'encouraging' ? 'Ready to continue where you left off?' : 'Continue when ready.'}</p></div></div>}
        {activeSession.mode === 'demo' && reminder && decision?.type && <div className="return-reminder demo-return" role="status">
          <button aria-label="Dismiss reminder" onClick={() => { setReminder(false); addEvent('Reminder dismissed', 'Reminder closed', 'intervention', simulationActive); }}><X size={16}/></button>
          <span aria-hidden="true"><Sparkles size={16}/></span>
          <div>
            <small>{simulationActive ? 'Simulation · ' : ''}{interventionName(decision.type)}</small>
            <strong>{decision.type === 'time-mirror' ? `You were away for ${formatDuration(decisionContext?.seconds ?? 0)}.` :
              decision.type === 'micro-mission' ? 'Choose one next step.' : decision.type === 'self-ghost' ? 'Compare your progress.' :
              activeSession.reminderTone === 'encouraging' ? 'Welcome back!' : 'You have returned to the task.'}</strong>
            <p>{decision.type === 'self-ghost' && decision.comparison
              ? `At the same point: ${decisionContext?.submitted ?? completion} answers now, ${decision.comparison.submittedQuestions} earlier.`
              : decision.challenge ?? (activeSession.reminderTone === 'encouraging' ? 'Ready to continue where you left off?' : 'Continue when ready.')}</p>
          </div>
        </div>}
        {activeSession.mode === 'demo' && <div className="recovery-status">
          <div><span>Task progress</span><strong>{completion} of {questions.length} submitted</strong></div>
          <div className="goal-track"><i style={{ width: `${completion / questions.length * 100}%` }}/></div>
          <p>Goal: {activeSession.completionGoal} answers</p>
        </div>}
      </aside>
    </main>
    {activeSession.mode === 'demo' && guideOpen && <aside className="symposium-guide" aria-label="Live demonstration guide"><button type="button" aria-label="Dismiss presenter guide" onClick={() => setGuideOpen(false)}><X/></button><span>LIVE DISTRACTION GUIDE</span><ol><li className="done">Read the task.</li><li className={events.some(event => event.label === 'Tab hidden') ? 'done' : ''}>Switch to another tab for at least six seconds.</li><li className={events.some(event => event.label === 'Tab returned') ? 'done' : ''}>Return to TaskReturn.</li><li className={events.some(event => event.label === 'Reminder displayed') ? 'done' : ''}>Observe the adaptive reminder.</li><li className={events.some(event => event.label === 'Task resumed') ? 'done' : ''}>Resume with a valid task action.</li><li>End the demo and inspect the Recovery Journey.</li></ol><p>Only genuine browser visibility events and task actions are measured.</p></aside>}
    {activeSession.mode === 'demo' && <section className="activity-timeline"><div className="timeline-heading"><span><Activity size={14}/>ACTIVITY TIMELINE</span><small>ACTUAL EVENTS UNLESS MARKED SIMULATED</small></div><div className="timeline-events">{events.slice(-6).map(event => <div key={event.id} className={`event event-${event.kind}`}><i/><span>{event.label}{event.simulated && <em>SIMULATED</em>}</span><small>{new Date(event.time).toLocaleTimeString([], { minute: '2-digit', second: '2-digit' })}</small></div>)}</div></section>}
    {activeSession.mode === 'demo' && <div className={`presenter-controls ${controlsOpen ? 'is-open' : ''}`}>
      <button className="presenter-toggle" aria-expanded={controlsOpen} onClick={() => setControlsOpen(value => !value)}><Gauge size={15}/>Presenter controls<ChevronDown size={14}/></button>
      <div className="presenter-actions" hidden={!controlsOpen}>
        <button onClick={reset}><RotateCcw/>Reset demo</button>
        <button onClick={simulateReturn}><EyeOff/>Simulate return</button>
        <button onClick={() => setInspector(value => !value)} aria-expanded={inspector}><Activity/>Decision Inspector</button>
        <button onClick={simulateReturn}><CircleDot/>Preview core states</button>
        <button onClick={() => setSimulatorOpen(value => !value)} aria-expanded={simulatorOpen}><Gauge/>Adaptive simulator</button>
        <button onClick={() => setGuideOpen(value => !value)} aria-expanded={guideOpen}><BookOpen/>Live demo guide</button>
        <button onClick={() => endSession()}><Flag/>End demo</button>
      </div>
      {controlsOpen && simulatorOpen && <section className="adaptive-simulator" aria-label="Adaptive Engine Simulator">
        <div className="simulator-head"><div><strong>Adaptive Engine Simulator</strong><small>Example inputs and results stay separate from live measurements.</small></div><button aria-label="Close adaptive simulator" onClick={() => setSimulatorOpen(false)}><X size={14}/></button></div>
        <div className="preset-grid">
          <button onClick={() => applyPreset('nudge')}><b>The Nudge</b><small>8s · first interruption</small></button>
          <button onClick={() => applyPreset('time-mirror')}><b>Time Mirror</b><small>35s · first interruption</small></button>
          <button onClick={() => applyPreset('self-ghost')}><b>Self-Ghost</b><small>Third interruption · history</small></button>
          <button onClick={() => applyPreset('micro-mission')}><b>Micro Mission</b><small>15s visible · left again</small></button>
        </div>
        <div className="simulator-fields">
          <label>Time away <output>{simulation.awaySeconds}s</output><input type="range" min="0" max="120" value={simulation.awaySeconds} onChange={event => setSimulation(value => ({ ...value, awaySeconds: Number(event.target.value) }))}/></label>
          <label>Qualifying interruptions <output>{simulation.distractions}</output><input type="range" min="0" max="10" value={simulation.distractions} onChange={event => setSimulation(value => ({ ...value, distractions: Number(event.target.value) }))}/></label>
          <label>Submitted questions <input type="number" min="0" max={questions.length} value={simulation.submitted} onChange={event => setSimulation(value => ({ ...value, submitted: event.target.valueAsNumber || 0 }))}/></label>
          <label>Earlier-session progress <input type="number" min="0" max={questions.length} disabled={!simulation.history} value={simulation.previousProgress} onChange={event => setSimulation(value => ({ ...value, previousProgress: event.target.valueAsNumber || 0 }))}/></label>
        </div>
        <div className="simulator-toggles" role="group" aria-label="Simulation conditions">
          <button aria-pressed={simulation.method === 'adaptive'} onClick={() => setSimulation(value => ({ ...value, method: 'adaptive' }))}>Adaptive</button>
          <button aria-pressed={simulation.method === 'fixed'} onClick={() => setSimulation(value => ({ ...value, method: 'fixed' }))}>Fixed</button>
          <button aria-pressed={simulation.history} onClick={() => setSimulation(value => ({ ...value, history: !value.history, previousProgress: 0 }))}>Earlier session</button>
          <button aria-pressed={simulation.visibleInactivity} onClick={() => setSimulation(value => ({ ...value, visibleInactivity: !value.visibleInactivity }))}>15s of visible inactivity</button>
          <button aria-pressed={simulation.subsequentDeparture} onClick={() => setSimulation(value => ({ ...value, subsequentDeparture: !value.subsequentDeparture }))}>Left again</button>
        </div>
        <div className="simulator-actions"><button onClick={() => runSimulation(simulation)}>Run Simulation</button><button onClick={resetSimulation}>Reset Simulation</button><button onClick={returnToLive}>Return to Live Mode</button></div>
        {simulationError && <p className="simulator-error" role="alert">{simulationError}</p>}
        {simulationActive && decision && <div className="simulator-output" role="status"><small>Simulated output</small><strong>{decision.type ? interventionName(decision.type) : 'No intervention'}</strong><span>{decision.reason}</span></div>}
      </section>}
    </div>}
    {activeSession.mode === 'demo' && inspector && <aside className="event-inspector" aria-label="Adaptive Decision Inspector">
      <div><span>Adaptive Decision Inspector</span><button aria-label="Close Decision Inspector" onClick={() => setInspector(false)}><X/></button></div>
      {decision && <section className="decision-tree">
        <strong>{decision.type ? interventionName(decision.type) : 'No intervention'}</strong>
        <small>{simulationActive ? 'Simulation' : 'Live return'} · {decision.reason}</small>
        {decisionContext && <dl>
          <div><dt>Time away</dt><dd>{formatDuration(decisionContext.seconds)}</dd></div>
          <div><dt>Qualifying interruptions</dt><dd>{decisionContext.interruptions}</dd></div>
          <div><dt>Prior reminder</dt><dd>{decisionContext.prior}</dd></div>
          <div><dt>Earlier session</dt><dd>{decisionContext.history}</dd></div>
        </dl>}
        {decision.checks.length > 0 && <details><summary>Eligibility checks</summary>{decision.checks.map(check =>
          <p key={check.label}><i className={check.passed ? 'pass' : 'fail'}/>{check.label}<em>{check.passed ? 'Passed' : 'Failed'} · {check.detail}</em></p>
        )}</details>}
      </section>}
      {events.slice().reverse().map(event => <article key={event.id}>
        <i className={`event-${event.kind}`}/><p><strong>{event.label}</strong><small>{event.detail}</small></p>{event.simulated && <em>Simulated</em>}
      </article>)}
    </aside>}
  </div>;
}

function LogicCanvas({ active }: { active: number }) {
  const points = useMemo(() => [{x:18,y:48,label:'A'}, {x:48,y:22,label:'B'}, {x:50,y:74,label:'C'}, {x:82,y:46,label:'D'}], []);
  return <div className="logic-canvas"><div className="logic-kicker"><FlaskConical size={14}/> ROUTE MATRIX {active + 1}</div><h1>{active === 0 ? 'Sequence the packet route' : 'Evaluate the signal rule'}</h1><p>{active === 0 ? 'Follow the dependency constraints and choose the only valid delivery sequence.' : 'Trace the given condition through the connected logic blocks.'}</p><svg viewBox="0 0 100 92" aria-hidden="true"><path d="M18 48 L48 22 L82 46 L50 74 Z"/><path d="M18 48 L50 74 M48 22 L50 74 M48 22 L82 46"/></svg>{points.map((point,index)=><div key={point.label} className={`logic-node node-${index}`} style={{left:`${point.x}%`,top:`${point.y}%`}}><span>{point.label}</span><i/></div>)}<div className="logic-scan"/></div>;
}
