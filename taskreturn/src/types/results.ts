import type { SessionConfiguration } from './session';
import type { InterventionRecord, InterventionType } from './intervention';

export interface SessionResultEvent {
  id: string;
  label: string;
  detail: string;
  time: number;
  elapsedSeconds: number;
  kind: string;
  simulated?: boolean;
  durationSeconds?: number;
  interventionId?: string;
  interventionType?: InterventionType;
}
export interface SessionResult {
  session: SessionConfiguration;
  startedAt: number;
  endedAt: number;
  durationSeconds: number;
  events: SessionResultEvent[];
  submittedQuestions: number;
  totalQuestions: number;
  correctAnswers: number;
  goalReached: boolean;
  interventionRecords: InterventionRecord[];
  simulatedEvents: number;
  submissions?: Array<{ questionId: string; elapsedSeconds: number; correct: boolean }>;
}
export interface ParticipantFeedback { helpfulness: number | null; annoyance: number | null; leavingReason: string; reminderComments: string; suggestions: string; submittedAt: number }
