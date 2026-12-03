import { lazy, Suspense, useEffect } from 'react';
import { Activity, ArrowLeft, Check, ChevronRight, Clock3, Focus, Gauge, RotateCcw, Sparkles, Target } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSession } from '../context/SessionContext';
import type { ParticipantFeedback } from '../types/results';
import { useState } from 'react';
import { FEEDBACK_SECONDS, TASK_SECONDS, researchRepository } from '../engine/researchRepository';
import { calculateResultsMetrics, feedbackEligible, formatDuration } from '../utils/resultsMetrics';
import ProductHeader from '../components/ProductHeader';
import '../styles/results.css';
import '../styles/recoveryJourney.css';

const RecoveryJourney = lazy(() => import('../components/RecoveryJourney'));
const interventions = [
  { type: 'nudge', name: 'The Nudge', icon: OrbitIcon },
  { type: 'time-mirror', name: 'Time Mirror', icon: Clock3 },
  { type: 'self-ghost', name: 'Self-Ghost', icon: Activity },
  { type: 'micro-mission', name: 'Micro Mission', icon: Target },
] as const;

function OrbitIcon({ size }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <circle cx="16" cy="16" r="7" stroke="currentColor" />
    <ellipse cx="16" cy="16" rx="14" ry="5" transform="rotate(-38 16 16)" stroke="currentColor" />
    <circle cx="16" cy="16" r="2" fill="currentColor" />
  </svg>;
}

function Feedback({ delivered, onSave }: { delivered: boolean; onSave: (feedback: ParticipantFeedback) => void }) {
  const [helpfulness, setHelpfulness] = useState<number | null>(null); const [annoyance, setAnnoyance] = useState<number | null>(null); const [reason, setReason] = useState(''); const [comments, setComments] = useState(''); const [suggestions, setSuggestions] = useState(''); const [saved, setSaved] = useState(false);
  const save = () => { onSave({ helpfulness: delivered ? helpfulness : null, annoyance: delivered ? annoyance : null, leavingReason: reason, reminderComments: comments, suggestions, submittedAt: Date.now() }); setSaved(true); };
  const scale = (labels: string[], state: number | null, set: (value: number) => void) => <div className="likert">{labels.map((label, index) => <button key={label} className={state === index + 1 ? 'selected' : ''} onClick={() => set(index + 1)}><b>{index + 1}</b><span>{label}</span></button>)}</div>;
  return <section className="feedback-card"><div className="section-kicker">PARTICIPANT FEEDBACK</div>{!delivered && <p className="not-applicable">No reminders were delivered, so reminder ratings are not applicable.</p>}{delivered && <><h3>How helpful were the reminders in helping you return to the task?</h3>{scale(['Not at all','Slightly','Moderately','Very','Extremely'], helpfulness, setHelpfulness)}<h3>How annoying did you find the reminders?</h3>{scale(['Not at all','Slightly','Moderately','Very','Extremely'], annoyance, setAnnoyance)}</>}<label>Reasons for leaving<textarea value={reason} onChange={event => setReason(event.target.value)} placeholder="Optional"/></label><label>Comments about the reminders<textarea value={comments} onChange={event => setComments(event.target.value)} placeholder="Optional"/></label><label>Suggestions<textarea value={suggestions} onChange={event => setSuggestions(event.target.value)} placeholder="Optional"/></label><button className="feedback-submit" onClick={save} disabled={saved}>{saved ? <><Check size={14}/> Feedback saved</> : 'Save feedback'}</button></section>;
}


export default function ResultsPage() {
  const { sessionResult: result, saveFeedback, feedback } = useSession();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (result?.session.mode !== 'research' || feedback) return;
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [result, feedback]);
  if (!result) return <main className="results-empty"><Sparkles size={30}/><h1>No session result yet.</h1><p>End a TaskReturn session to review it here.</p><Link to="/demo" className="results-button"><ArrowLeft size={15}/> Start Demo</Link></main>;

  const delivered = feedbackEligible(result);
  const research = result.session.mode === 'research';
  const early = research && result.durationSeconds < TASK_SECONDS;
  const feedbackTime = Math.max(0, Math.ceil((result.endedAt + FEEDBACK_SECONDS * 1000 - now) / 1000));
  const metrics = calculateResultsMetrics(result);
  const completion = Math.round(metrics.completionRate * 100);
  const accuracy = metrics.accuracy === null ? null : Math.round(metrics.accuracy * 100);
  const deliveredCount = result.interventionRecords.filter(record => !record.simulated).length;
  const recoveryCount = result.interventionRecords.filter(record => !record.simulated && record.recoverySeconds !== undefined).length;
  const durationOrUnavailable = (seconds: number | null) => seconds === null ? 'Unavailable' : formatDuration(seconds);
  const metricCards = [
    { label: 'Mean recovery', value: durationOrUnavailable(metrics.meanRecovery), note: `Median: ${durationOrUnavailable(metrics.medianRecovery)}`, Icon: Activity, key: true },
    { label: 'Qualifying interruptions', value: metrics.qualifyingCount, note: 'Individual absences of at least 5 seconds', Icon: Focus },
    { label: 'Qualifying time away', value: formatDuration(metrics.qualifyingAway), note: `${formatDuration(metrics.totalAway)} away in total`, Icon: Clock3 },
    { label: 'Task completion', value: `${completion}%`, note: `${result.submittedQuestions} of ${result.totalQuestions} answers submitted`, Icon: Gauge },
  ];

  return <main className={`results-page journey-page ${research ? 'research-results' : ''}`}>
    <ProductHeader context={research ? 'Research Mode' : 'Demo Mode'} back={research ? undefined : { to: '/demo', label: 'Demo options' }}/>
    <section className="completion-hero">
      <p className="tr-eyebrow">{early ? 'Session ended early' : 'Session complete'}</p>
      <h1>{research ? 'Session feedback' : 'Your session results'}</h1>
      <p>{research ? 'Use the questions below to share feedback about your session.' : `${formatDuration(result.durationSeconds, 0)} session · Recorded browser visibility and task actions`}</p>
    </section>
    <div className="journey-content">
      {!research && <>
        <section className="journey-metrics" aria-label="Session metrics">
          {metricCards.map(({ label, value, note, Icon, key }) => <article key={label} className={`journey-metric ${key ? 'is-key' : ''}`}>
            <Icon size={17} aria-hidden="true" /><h2>{label}</h2><strong>{value}</strong><p>{note}</p>
          </article>)}
        </section>
        <p className="tr-metric-note">{recoveryCount} measured {recoveryCount === 1 ? 'recovery' : 'recoveries'} · {deliveredCount - recoveryCount} without a recorded task action. Recovery is timed from visible return to the first valid task action.</p>
        <Suspense fallback={<div className="journey-loading">Loading Recovery Journey…</div>}>
          <RecoveryJourney result={result} />
        </Suspense>
        <div className="journey-detail-grid">
          <section className="journey-panel">
            <h2>Intervention summary</h2>
            <div className="intervention-cards">
              {interventions.map(({ type, name, icon: Icon }) => {
                const records = result.interventionRecords.filter(record => !record.simulated && record.type === type);
                const observed = records.flatMap(record => record.recoverySeconds === undefined ? [] : [record.recoverySeconds]);
                const mean = observed.length ? formatDuration(observed.reduce((sum, seconds) => sum + seconds, 0) / observed.length) : null;
                return <article className={`intervention-mini ${type}`} key={type}>
                  <span className="intervention-icon"><Icon size={23} /></span><h3>{name}</h3><strong>{records.length} delivered</strong>
                  <p>{mean ? `${mean} mean · ${observed.length} observed` : 'No measured recovery'}</p>
                </article>;
              })}
            </div>
          </section>
          <section className="journey-panel task-performance">
            <h2>Task performance</h2>
            <div className="task-score">
              <div className="task-dial" style={{ background: `conic-gradient(#55e5e7 ${completion}%, #172c43 0)` }}>
                <div><strong>{completion}%</strong><span>complete</span></div>
              </div>
              <dl><div><dt>Submitted</dt><dd>{result.submittedQuestions} / {result.totalQuestions}</dd></div>
                <div><dt>Correct</dt><dd>{result.correctAnswers} / {result.submittedQuestions}</dd></div>
                <div><dt>Answer accuracy</dt><dd>{accuracy === null ? 'Unavailable' : `${accuracy}%`}</dd></div>
                <div><dt>Correct out of all questions</dt><dd>{result.totalQuestions ? `${Math.round(result.correctAnswers / result.totalQuestions * 100)}%` : 'Unavailable'}</dd></div>
                <div><dt>Personal goal</dt><dd>{result.goalReached ? 'Reached' : 'Not reached'}</dd></div>
              </dl>
            </div>
          </section>
        </div>
      </>}
      {research && !feedback && <p>{feedbackTime ? `Feedback time remaining: ${formatDuration(feedbackTime, 0)}` : 'The feedback window has ended.'}</p>}
      {(!research || (feedbackTime > 0 && !feedback)) && <Feedback delivered={delivered} onSave={value => {
        researchRepository.feedback(result.session.sessionId, result.session.mode, value);
        saveFeedback(value);
      }}/>}
      {feedback && <p className="saved-note" role="status"><Check size={13} /> Feedback saved for this temporary session.</p>}
    </div>
    <footer className="results-footer">{!research && <Link className="results-button" to="/demo"><RotateCcw size={15}/> Start New Demo</Link>}<Link to="/" className="quiet-link">Return to Home <ChevronRight size={14}/></Link></footer>
  </main>;
}
