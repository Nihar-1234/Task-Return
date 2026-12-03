import type { ReminderMethod, ReminderTone, SessionMode, TaskType } from './session';

export type InterventionType = 'nudge' | 'time-mirror' | 'self-ghost' | 'micro-mission';

export interface PreviousReminderOutcome {
  deliveredAt: number;
  visibleInactivityMet: boolean;
  firstTaskActionAt?: number;
  subsequentlyLeft: boolean;
}

export interface EarlierSessionProgress {
  sessionId: string;
  taskType: TaskType;
  elapsedSeconds: number;
  submittedQuestions: number;
  recordedAt: number;
}

export interface InterventionDecisionInput {
  mode: SessionMode;
  reminderMethod: ReminderMethod;
  reminderTone: ReminderTone;
  sessionStartedAt: number;
  now: number;
  returnedToTask: boolean;
  returnEventId: string;
  interruptionSeconds: number;
  qualifyingDistractionCount: number;
  reminderEnabled: boolean;
  deliveredReturnEventIds: string[];
  previousReminder?: PreviousReminderOutcome;
  earlierSessions: EarlierSessionProgress[];
  taskType: TaskType;
  completionGoal: number;
  submittedQuestions: number;
  totalQuestions: number;
  remainingSessionSeconds: number;
}

export interface InterventionDecision {
  type: InterventionType | null;
  eligible: boolean;
  reason: string;
  checks: Array<{ label: string; passed: boolean; detail: string }>;
  challenge?: string;
  comparison?: EarlierSessionProgress;
}

export interface InterventionRecord {
  interventionId: string;
  sessionId: string;
  returnEventId: string;
  type: InterventionType;
  method: ReminderMethod;
  tone: ReminderTone;
  deliveredAt: number;
  decisionReason: string;
  interruptionSeconds: number;
  qualifyingDistractionCount: number;
  dismissedAt?: number;
  firstTaskActionAt?: number;
  recoverySeconds?: number;
  visibleInactivityMet?: boolean;
  subsequentlyLeft?: boolean;
  objectiveCompleted?: boolean;
  simulated?: boolean;
}
