import { CONDITION_MAP, COUNTERBALANCE_ORDERS } from '../types/session.ts';
import type { CounterbalanceOrder, ResearchCondition, SessionConfiguration } from '../types/session.ts';
import type { ParticipantFeedback, SessionResult, SessionResultEvent } from '../types/results.ts';
import type { InterventionRecord, InterventionType } from '../types/intervention.ts';
import { researchTaskMaterials, validateResearchTaskMaterial, type MaterialStatus } from '../data/researchTaskMaterials.ts';

export type Environment = 'synthetic' | 'demo' | 'pilot' | 'research';
export type Status = 'pending' | 'completed' | 'incomplete' | 'withdrawn';
export type Submission = { questionId: string; elapsedSeconds: number; correct: boolean };
export type PilotReview = { completionSeconds: number; attempted: number; correct: number; difficulty: number; ambiguousQuestionIds: string[]; technicalProblems: string; reviewedAt: number };
export type StudySession = {
  id: string; code?: string; number: number; condition?: ResearchCondition;
  taskType: SessionConfiguration['taskType']; form: string; method: SessionConfiguration['reminderMethod'];
  status: Status; result?: SessionResult; feedback?: ParticipantFeedback; submissions: Submission[];
  scheduledStartAt?: number; availableAt?: number; pilotReview?: PilotReview;
};
export type Participant = { code: string; sequence?: CounterbalanceOrder; sessions: StudySession[] };
export type Dataset = { participants: Participant[]; sessions: StudySession[] };
export type HumanReadinessKey = 'answerKeysReviewed' | 'completeSessionTested' | 'pilotTestingCompleted' | 'dataExportsVerified' | 'consentMaterialsApproved' | 'universityApprovalConfirmed';
export type ProtocolState = {
  allocationApproved: boolean;
  formStrategyApproved: boolean;
  materialStatuses: Record<string, MaterialStatus>;
  humanReadiness: Record<HumanReadinessKey, boolean>;
};
export interface ResearchRepository {
  read(environment: Environment): Dataset;
  enroll(code: string, sequence: CounterbalanceOrder, approved: boolean): string | null;
  withdrawPending(code: string): boolean;
  next(code: string, now?: number): StudySession | undefined;
  schedule(code: string, sessionNumber: number, startAt: number): string | null;
  record(result: SessionResult): boolean;
  feedback(sessionId: string, mode: 'demo' | 'research', feedback: ParticipantFeedback): void;
  protocol(): ProtocolState;
  approveProtocol(key: 'allocationApproved' | 'formStrategyApproved', value: boolean): void;
  setMaterialStatus(form: string, status: MaterialStatus): void;
  setReadiness(key: HumanReadinessKey, value: boolean): void;
  readiness(): Record<string, boolean>;
  addPilotReview(form: string, review: Omit<PilotReview, 'reviewedAt'>): string | null;
  clearDemo(): void;
}
export const ALLOCATION = [3, 3, 2, 2] as const;
export const TARGET = 10;
export const TASK_SECONDS = 1080;
export const FEEDBACK_SECONDS = 120;
export const REMINDER_FREE_SECONDS = 120;
export const REMINDER_ENABLED_SECONDS = 960;
export const BREAK_SECONDS = 300;

export type ProtocolPhase = 'task-no-reminders' | 'task-reminders-enabled' | 'feedback' | 'complete';
export function protocolPhase(elapsedSeconds: number): ProtocolPhase {
  if (elapsedSeconds < REMINDER_FREE_SECONDS) return 'task-no-reminders';
  if (elapsedSeconds < TASK_SECONDS) return 'task-reminders-enabled';
  if (elapsedSeconds < TASK_SECONDS + FEEDBACK_SECONDS) return 'feedback';
  return 'complete';
}
export const remindersEnabledAt = (elapsedSeconds: number) => protocolPhase(elapsedSeconds) === 'task-reminders-enabled';

function assignedForm(condition: ResearchCondition, alternate: boolean) {
  const first = condition === 'A' || condition === 'C';
  const formNumber = first !== alternate ? 1 : 2;
  return condition === 'A' || condition === 'B' ? `reading-form-${formNumber}` : `problem-form-${formNumber}`;
}

function assign(code: string, sequence: CounterbalanceOrder, prefix: string, alternate = false): Participant {
  return { code, sequence, sessions: Array.from(sequence, (letter, i) => {
    const condition = letter as ResearchCondition;
    const form = CONDITION_MAP[condition];
    return { id: `${prefix}-${code}-${i + 1}`, code, number: i + 1, condition, taskType: form.taskType,
      form: assignedForm(condition, alternate), method: form.reminderMethod, status: 'pending', submissions: [] };
  }) };
}

export function syntheticDataset(): Dataset {
  let seed = 89321;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const participants = ALLOCATION.flatMap((count, i) => Array.from({ length: count }, () => COUNTERBALANCE_ORDERS[i]))
    .map((sequence, i) => assign(`ST${String(i + 1).padStart(3, '0')}`, sequence, 'SYN', i % 2 === 1));
  participants.forEach((participant, p) => participant.sessions.forEach((record, s) => {
    if (s === 3 && p % 3 === 0) return;
    const startedAt = Date.UTC(2026, 0, 12 + Math.floor(s / 2), 14 + p, s % 2 ? 25 : 0);
    const durationSeconds = TASK_SECONDS;
    const events: SessionResultEvent[] = [];
    const interventionRecords: InterventionRecord[] = [];
    const push = (label: string, t: number, kind = 'system', meta: Partial<SessionResultEvent> = {}) => events.push({
      id: `${record.id}-e${events.length}`, label, kind, detail: label, time: startedAt + t * 1000, elapsedSeconds: t, ...meta,
    });
    const intendedSubmissions = 4 + Math.floor(random() * 5);
    record.submissions = Array.from({ length: intendedSubmissions }, (_, i) => ({
      questionId: `${record.form}-${i + 1}`, elapsedSeconds: 83 + i * 126, correct: random() < .73,
    }));
    push('Session started', 0);
    const config: SessionConfiguration = {
      sessionId: record.id, mode: 'research', participantCode: record.code, sessionNumber: record.number,
      assignedCondition: record.condition, taskForm: record.form, taskType: record.taskType,
      reminderMethod: record.method, reminderTone: p % 2 ? 'neutral' : 'encouraging', completionGoal: 8,
      totalQuestions: 8, sessionDurationMinutes: 20, consentStatus: false, createdAt: new Date(startedAt).toISOString(),
    };
    const interruptions = 1 + Math.floor(random() * 4);
    for (let i = 0; i < interruptions; i++) {
      const away = 5 + Math.round(random() * 42);
      const t = 183 + i * 201 + Math.round(random() * 34);
      const type: InterventionType = record.method === 'fixed' ? 'nudge' : i >= 3 ? 'micro-mission' :
        i === 2 && s > 0 ? 'self-ghost' : i >= 1 || away >= 30 ? 'time-mirror' : 'nudge';
      const interventionId = `${record.id}-i${i + 1}`;
      const recoverySeconds = random() < .83 ? Math.round((2 + random() * 29) * 10) / 10 : undefined;
      push('Tab hidden', t - away, 'activity');
      push('Tab returned', t, 'activity', { durationSeconds: away, detail: `Away for ${away}s` });
      const returnEventId = events[events.length - 1].id;
      push('Reminder displayed', t + .1, 'intervention', { interventionType: type, interventionId });
      interventionRecords.push({ interventionId, sessionId: record.id, returnEventId, type, method: record.method,
        tone: config.reminderTone, deliveredAt: startedAt + t * 1000 + 100, decisionReason: 'Synthetic observation', interruptionSeconds: away,
        qualifyingDistractionCount: i + 1, recoverySeconds,
        firstTaskActionAt: recoverySeconds === undefined ? undefined : startedAt + (t + .1 + recoverySeconds) * 1000 });
      if (recoverySeconds !== undefined) push('Task resumed', t + .1 + recoverySeconds, 'activity', { durationSeconds: recoverySeconds, interventionId });
    }
    const blocked = interventionRecords.map((item, index) => {
      const delivery = (item.deliveredAt - startedAt) / 1000;
      const next = interventionRecords[index + 1];
      return { from: delivery - item.interruptionSeconds,
        until: item.recoverySeconds === undefined ? next ? (next.deliveredAt - startedAt) / 1000 : durationSeconds : delivery + item.recoverySeconds };
    });
    record.submissions = record.submissions.filter(submission => !blocked.some(window =>
      submission.elapsedSeconds >= window.from && submission.elapsedSeconds < window.until));
    const submittedQuestions = record.submissions.length;
    record.submissions.forEach(submission => push('Answer submitted', submission.elapsedSeconds, 'answer'));
    push('Session ended', durationSeconds);
    record.status = 'completed';
    record.result = { session: config, startedAt, endedAt: startedAt + durationSeconds * 1000, durationSeconds,
      events: events.sort((a, b) => a.time - b.time), submittedQuestions, totalQuestions: 8,
      correctAnswers: record.submissions.filter(item => item.correct).length, goalReached: submittedQuestions === 8,
      interventionRecords, simulatedEvents: 0 };
    if (random() > .1) record.feedback = { helpfulness: 1 + Math.floor(random() * 5), annoyance: 1 + Math.floor(random() * 5),
      leavingReason: p % 3 === 0 ? 'Checked another task.' : '', reminderComments: '', suggestions: '', submittedAt: record.result.endedAt + 54000 };
  }));
  return { participants, sessions: participants.flatMap(item => item.sessions) };
}

export function createResearchRepository(): ResearchRepository {
  let synthetic: Dataset | undefined;
  const participants: Participant[] = [];
  const demos = new Map<string, StudySession>();
  const pilots = new Map<string, StudySession>();
  const protocolState: ProtocolState = {
    allocationApproved: false,
    formStrategyApproved: false,
    materialStatuses: Object.fromEntries(researchTaskMaterials.map(material => [material.id, material.status])),
    humanReadiness: { answerKeysReviewed: false, completeSessionTested: false, pilotTestingCompleted: false, dataExportsVerified: false, consentMaterialsApproved: false, universityApprovalConfirmed: false },
  };
  const repository: ResearchRepository = {
    read(environment) {
      if (environment === 'synthetic') return structuredClone(synthetic ??= syntheticDataset());
      if (environment === 'demo') return { participants: [], sessions: structuredClone([...demos.values()]) };
      if (environment === 'pilot') return { participants: [], sessions: structuredClone([...pilots.values()]) };
      return structuredClone({ participants, sessions: participants.flatMap(item => item.sessions) });
    },
    enroll(raw, sequence, approved) {
      const code = raw.trim().toUpperCase();
      if (!/^ST[0-9]{3}$/.test(code)) return 'Use a coded identifier such as ST001.';
      if (participants.some(item => item.code === code)) return 'That participant code already exists.';
      if (!approved || !protocolState.allocationApproved || !protocolState.formStrategyApproved) return 'Approve the allocation and balanced task-form strategy before enrollment.';
      const index = COUNTERBALANCE_ORDERS.indexOf(sequence);
      if (index < 0 || participants.filter(item => item.sequence === sequence).length >= ALLOCATION[index]) return 'This proposed sequence allocation is full.';
      const participant = assign(code, sequence, 'RP', participants.length % 2 === 1);
      participant.sessions[0].scheduledStartAt = Date.now();
      participant.sessions[0].availableAt = participant.sessions[0].scheduledStartAt;
      participants.push(participant);
      return null;
    },
    next(code, now = Date.now()) {
      const participant = participants.find(item => item.code === code.trim().toUpperCase());
      const next = participant?.sessions.find(item => item.status === 'pending');
      if (!next) return;
      if (next.scheduledStartAt === undefined || now < next.scheduledStartAt) return;
      const previous = participant?.sessions[next.number - 2];
      const previousEnd = previous?.result?.endedAt;
      if (previousEnd !== undefined) {
        const availableAt = previousEnd + (FEEDBACK_SECONDS + BREAK_SECONDS) * 1000;
        if (now < availableAt) return;
        if (next.number === 3 && new Date(previousEnd).toDateString() === new Date(now).toDateString()) return;
      }
      return structuredClone(next);
    },
    schedule(raw, sessionNumber, startAt) {
      const participant = participants.find(item => item.code === raw.trim().toUpperCase());
      const target = participant?.sessions[sessionNumber - 1];
      if (!target || target.status !== 'pending' || !Number.isFinite(startAt)) return 'Choose a valid pending session and start time.';
      if (participant!.sessions.some(item => item.number < sessionNumber && item.status !== 'completed')) return 'Earlier sessions must be completed in order.';
      const previous = participant!.sessions[sessionNumber - 2];
      if (previous?.result) {
        const earliest = previous.result.endedAt + (FEEDBACK_SECONDS + BREAK_SECONDS) * 1000;
        if (startAt < earliest) return 'Allow the feedback period and five-minute break before the next session.';
        if (sessionNumber === 3 && new Date(previous.result.endedAt).toDateString() === new Date(startAt).toDateString()) return 'Session 3 must be scheduled on the second study day.';
      }
      target.scheduledStartAt = startAt;
      target.availableAt = startAt;
      return null;
    },
    withdrawPending(code) {
      const pending = participants.find(item => item.code === code)?.sessions.filter(item => item.status === 'pending') ?? [];
      pending.forEach(item => { item.status = 'withdrawn'; });
      return pending.length > 0;
    },
    record(result) {
      const configuration = result.session;
      const clean: SessionResult = structuredClone({ ...result, events: result.events.filter(event => !event.simulated),
        interventionRecords: result.interventionRecords.filter(record => !record.simulated), simulatedEvents: 0 });
      if (clean.interventionRecords.some(record => record.sessionId !== configuration.sessionId)) return false;
      if (configuration.mode === 'research') {
        const slot = repository.next(configuration.participantCode ?? '');
        if (!slot || slot.id !== configuration.sessionId || slot.condition !== configuration.assignedCondition ||
          slot.form !== configuration.taskForm || slot.method !== configuration.reminderMethod || slot.taskType !== configuration.taskType ||
          slot.number !== configuration.sessionNumber) return false;
        const target = participants.find(item => item.code === slot.code)!.sessions[slot.number - 1];
        target.status = result.durationSeconds >= TASK_SECONDS ? 'completed' : 'incomplete';
        target.result = clean;
        target.submissions = clean.submissions ?? [];
        return true;
      }
      if (demos.has(configuration.sessionId)) return false;
      demos.set(configuration.sessionId, { id: configuration.sessionId, number: configuration.sessionNumber, taskType: configuration.taskType,
        form: configuration.taskForm, method: configuration.reminderMethod, status: result.submittedQuestions === result.totalQuestions ? 'completed' : 'incomplete',
        result: clean, submissions: clean.submissions ?? [] });
      return true;
    },
    feedback(sessionId, mode, value) {
      const session = mode === 'demo' ? demos.get(sessionId) : participants.flatMap(item => item.sessions).find(item => item.id === sessionId);
      if (session?.result && !session.feedback &&
        (mode === 'demo' || value.submittedAt <= session.result.endedAt + FEEDBACK_SECONDS * 1000)) session.feedback = structuredClone(value);
    },
    protocol() { return structuredClone(protocolState); },
    approveProtocol(key, value) { protocolState[key] = value; },
    setMaterialStatus(form, status) { if (form in protocolState.materialStatuses) protocolState.materialStatuses[form] = status; },
    setReadiness(key, value) { protocolState.humanReadiness[key] = value; },
    readiness() {
      const materialValidationPassed = researchTaskMaterials.every(material => validateResearchTaskMaterial(material).length === 0);
      return { taskMaterialsCreated: materialValidationPassed, answerKeysInternallyConsistent: materialValidationPassed,
        allocationApproved: protocolState.allocationApproved, formStrategyApproved: protocolState.formStrategyApproved,
        allMaterialsResearcherApproved: Object.values(protocolState.materialStatuses).every(status => status === 'Researcher approved'),
        ...protocolState.humanReadiness, secureBackendAvailable: false, authenticationAvailable: false };
    },
    addPilotReview(form, review) {
      const material = researchTaskMaterials.find(item => item.id === form);
      if (!material) return 'Choose a valid research task form.';
      if (!Number.isFinite(review.completionSeconds) || review.completionSeconds <= 0 || review.attempted < 0 || review.attempted > 8 || review.correct < 0 || review.correct > review.attempted || review.difficulty < 1 || review.difficulty > 5) return 'Enter valid completion, attempt, accuracy, and difficulty values.';
      const id = `PILOT-${form}-${pilots.size + 1}`;
      pilots.set(id, { id, number: pilots.size + 1, taskType: material.taskType, form, method: 'fixed', status: 'completed', submissions: [], pilotReview: { ...structuredClone(review), reviewedAt: Date.now() } });
      return null;
    },
    clearDemo() { demos.clear(); },
  };
  return repository;
}

export const researchRepository = createResearchRepository();
