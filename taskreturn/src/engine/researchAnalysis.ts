import { awayDuration } from '../utils/resultsMetrics.ts';
import type { Environment, StudySession } from './researchRepository.ts';

export const mean = (values: number[]) => values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
export function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  return n ? (sorted[Math.floor(n / 2)] + sorted[Math.floor((n - 1) / 2)]) / 2 : null;
}
export const interruptions = (session: StudySession) => session.result?.events.filter(event =>
  !event.simulated && event.label === 'Tab returned' && awayDuration(event) >= 5) ?? [];
export const reminders = (session: StudySession) => session.result?.interventionRecords.filter(item => !item.simulated) ?? [];
export const recoveries = (session: StudySession) => reminders(session).flatMap(item => item.recoverySeconds === undefined ? [] : [item.recoverySeconds]);

export function summarize(sessions: StudySession[]) {
  const recorded = sessions.filter(item => item.result);
  const responses = recorded.filter(item => item.feedback);
  const measurements = recorded.flatMap(recoveries);
  const submissions = recorded.reduce((sum, item) => sum + item.result!.submittedQuestions, 0);
  const correct = recorded.reduce((sum, item) => sum + item.result!.correctAnswers, 0);
  const questions = recorded.reduce((sum, item) => sum + item.result!.totalQuestions, 0);
  const away = recorded.flatMap(interruptions);
  return {
    participants: new Set(recorded.flatMap(item => item.code ? [item.code] : [])).size,
    completed: recorded.filter(item => item.status === 'completed').length, recorded: recorded.length,
    interruptions: away.length, awaySeconds: away.reduce((sum, event) => sum + awayDuration(event), 0),
    measurements, incomplete: recorded.flatMap(reminders).length - measurements.length,
    mean: mean(measurements), median: median(measurements), responses: responses.length,
    completionRate: questions ? submissions / questions : null,
    accuracy: submissions ? correct / submissions : null,
    overallCorrectRate: questions ? correct / questions : null, correct, submissions, questions,
  };
}

export function paired(sessions: StudySession[], task: StudySession['taskType']) {
  const group = sessions.filter(item => item.taskType === task && item.code);
  const codes = [...new Set(group.map(item => item.code!))].sort();
  const pairs = codes.flatMap(code => {
    const observations = group.filter(item => item.code === code && item.status === 'completed');
    const fixed = mean(observations.filter(item => item.method === 'fixed').flatMap(recoveries));
    const adaptive = mean(observations.filter(item => item.method === 'adaptive').flatMap(recoveries));
    return fixed === null || adaptive === null ? [] : [{ code, fixed, adaptive, difference: adaptive - fixed }];
  });
  return { pairs, excluded: codes.length - pairs.length };
}

export function ratings(sessions: StudySession[], field: 'helpfulness' | 'annoyance') {
  const recorded = sessions.filter(item => item.result);
  const values = recorded.flatMap(item => {
    const rating = item.feedback?.[field];
    return typeof rating === 'number' && Number.isInteger(rating) && rating >= 1 && rating <= 5 ? [rating] : [];
  });
  const unavailable = recorded.filter(item => item.feedback && !reminders(item).length && item.feedback[field] === null).length;
  return { counts: [1, 2, 3, 4, 5].map(rating => values.filter(value => value === rating).length),
    valid: values.length, unavailable, missing: recorded.length - values.length - unavailable, mean: mean(values) };
}

type Row = Record<string, string | number | boolean | null>;
const columns = {
  assignments: ['sessionId','participantCode','sequence','sessionNumber','day','condition','taskType','taskForm','reminderMethod','status','endedAtMs'],
  sessions: ['sessionId','participantCode','sessionNumber','condition','taskType','taskForm','reminderMethod','status','startedAtMs','endedAtMs','durationSeconds','submittedQuestions','correctAnswers','totalQuestions','completionRate','answerAccuracy','overallCorrectRate','qualifyingInterruptions','qualifyingAwaySeconds'],
  activity: ['sessionId','eventId','event','timestampMs','elapsedSeconds','durationSeconds'],
  interruptions: ['sessionId','eventId','timestampMs','elapsedSeconds','awaySeconds'],
  recoveries: ['sessionId','interventionId','firstTaskActionAtMs','recoverySeconds'],
  interventions: ['sessionId','interventionId','returnEventId','intervention','reminderMethod','tone','timestampMs','decisionReason'],
  submissions: ['sessionId','questionId','elapsedSeconds','correct'],
  feedback: ['sessionId','helpfulness','annoyance','ratingApplicable','leavingReason','reminderComments','suggestions','submittedAtMs'],
} as const;
export const exportTypes = Object.keys(columns) as Array<keyof typeof columns>;
export const dictionary: Record<string, string> = {
  environment: 'Source partition. Synthetic rows are illustrative, never research observations.',
  sessionId: 'Stable session identifier and join key.', participantCode: 'Coded prototype identifier. Anonymous demo is blank.',
  sequence: 'Counterbalanced condition order.', sessionNumber: 'Position in an assigned sequence.', day: 'Scheduled study day.',
  condition: 'Assigned A/B/C/D condition. Anonymous demo is blank.', taskType: 'Reading or problem-solving.',
  taskForm: 'Assigned task form identifier.', reminderMethod: 'Fixed or adaptive.', status: 'Pending, completed, incomplete, or withdrawn.',
  startedAtMs: 'Task start in Unix milliseconds.', endedAtMs: 'Task end in Unix milliseconds.',
  durationSeconds: 'Elapsed duration in seconds. For activity rows, measured duration associated with that event.',
  submittedQuestions: 'Distinct questions answered.', correctAnswers: 'Final correct answers.', totalQuestions: 'Questions available.',
  completionRate: 'Submitted questions divided by eight available questions.', answerAccuracy: 'Correct answers divided by submitted questions; unavailable when none are submitted.', overallCorrectRate: 'Correct answers divided by eight available questions.',
  qualifyingInterruptions: 'Individual hidden intervals of at least five seconds ending in a visible return.',
  qualifyingAwaySeconds: 'Sum of qualifying hidden intervals, in seconds.',
  eventId: 'Stable browser event identifier.', event: 'Recorded browser visibility transition.',
  timestampMs: 'Event or intervention timestamp in Unix milliseconds.', elapsedSeconds: 'Time since task start in seconds.',
  awaySeconds: 'Hidden interval duration in seconds.', interventionId: 'Stable reminder delivery identifier.',
  firstTaskActionAtMs: 'First observed task action after reminder, Unix milliseconds.',
  recoverySeconds: 'Seconds from the visible return timestamp to the first valid task action. Missing is unobserved. Reminder dismissal and 3D interaction do not count.',
  returnEventId: 'ID of the return that prompted the reminder.', intervention: 'Delivered intervention type.',
  tone: 'Neutral or encouraging reminder wording.', decisionReason: 'Recorded engine rationale or synthetic provenance.',
  questionId: 'Question identifier. Each row is a submitted attempt.', correct: 'Whether the attempt was correct.',
  helpfulness: 'Helpfulness rating 1–5.', annoyance: 'Annoyance rating 1–5.', ratingApplicable: 'Whether a reminder was delivered.',
  leavingReason: 'Optional coded response about leaving.', reminderComments: 'Optional reminder comments.', suggestions: 'Optional suggestions.',
  submittedAtMs: 'Feedback submission in Unix milliseconds.',
};

export function makeExport(environment: Environment, sessions: StudySession[], type: keyof typeof columns, sequences: Record<string, string>) {
  const fields = ['environment', ...columns[type]];
  const rows = sessions.flatMap((session): Row[] => {
    const result = session.result;
    const sessionId = session.id;
    const base = { sessionId, participantCode: session.code ?? null, sessionNumber: session.number,
      condition: session.condition ?? null, taskType: session.taskType, taskForm: session.form, reminderMethod: session.method, status: session.status };
    if (type === 'assignments') return session.code ? [{ ...base, sequence: sequences[session.code] ?? null, day: Math.ceil(session.number / 2), endedAtMs: result?.endedAt ?? null }] : [];
    if (type === 'sessions') return [{ ...base, startedAtMs: result?.startedAt ?? null, endedAtMs: result?.endedAt ?? null,
      durationSeconds: result?.durationSeconds ?? null, submittedQuestions: result?.submittedQuestions ?? null,
      correctAnswers: result?.correctAnswers ?? null, totalQuestions: result?.totalQuestions ?? null,
      completionRate: result ? result.submittedQuestions / 8 : null,
      answerAccuracy: result && result.submittedQuestions ? result.correctAnswers / result.submittedQuestions : null,
      overallCorrectRate: result ? result.correctAnswers / 8 : null,
      qualifyingInterruptions: result ? interruptions(session).length : null,
      qualifyingAwaySeconds: result ? interruptions(session).reduce((sum, event) => sum + awayDuration(event), 0) : null }];
    if (type === 'activity') return (result?.events ?? []).filter(event => !event.simulated && ['Tab hidden','Tab returned'].includes(event.label))
      .map(event => ({ sessionId, eventId: event.id, event: event.label, timestampMs: event.time, elapsedSeconds: event.elapsedSeconds, durationSeconds: event.durationSeconds ?? null }));
    if (type === 'interruptions') return interruptions(session).map(event => ({ sessionId, eventId: event.id, timestampMs: event.time, elapsedSeconds: event.elapsedSeconds, awaySeconds: awayDuration(event) }));
    if (type === 'recoveries') return reminders(session).map(item => ({ sessionId, interventionId: item.interventionId, firstTaskActionAtMs: item.firstTaskActionAt ?? null, recoverySeconds: item.recoverySeconds ?? null }));
    if (type === 'interventions') return reminders(session).map(item => ({ sessionId, interventionId: item.interventionId, returnEventId: item.returnEventId, intervention: item.type,
      reminderMethod: item.method, tone: item.tone, timestampMs: item.deliveredAt, decisionReason: item.decisionReason }));
    if (type === 'submissions') return session.submissions.map(item => ({ sessionId, ...item }));
    const feedback = session.feedback;
    return feedback ? [{ sessionId, helpfulness: feedback.helpfulness, annoyance: feedback.annoyance, ratingApplicable: reminders(session).length > 0,
      leavingReason: feedback.leavingReason, reminderComments: feedback.reminderComments, suggestions: feedback.suggestions, submittedAtMs: feedback.submittedAt }] : [];
  }).map(row => Object.fromEntries(fields.map(field => [field, field === 'environment' ? environment : row[field] ?? null])));
  const quote = (value: Row[string]) => {
    if (value === null) return '';
    const str = String(value);
    const safe = typeof value === 'string' && /^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/.test(str) ? "'" + str : str;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  return {
    rows, csv: [fields.join(','), ...rows.map(row => fields.map(field => quote(row[field])).join(','))].join('\r\n'),
    json: JSON.stringify({ environment, synthetic: environment === 'synthetic', dataset: type, missing: 'null in JSON, empty in CSV',
      fields: Object.fromEntries(fields.map(field => [field, dictionary[field]])), records: rows }, null, 2),
  };
}
