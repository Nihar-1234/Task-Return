import type { InterventionDecisionInput, InterventionType } from '../types/intervention';
import { decideIntervention } from './interventionEngine.ts';

export interface SimulatorInput {
  awaySeconds: number;
  distractions: number;
  method: 'fixed' | 'adaptive';
  history: boolean;
  visibleInactivity: boolean;
  subsequentDeparture: boolean;
  submitted: number;
  previousProgress: number;
}

export function interventionPreset(type: InterventionType, totalQuestions: number): SimulatorInput {
  return {
    awaySeconds: type === 'time-mirror' ? 35 : 8,
    distractions: type === 'self-ghost' ? 3 : type === 'micro-mission' ? 2 : 1,
    method: 'adaptive',
    history: type === 'self-ghost',
    visibleInactivity: type === 'micro-mission',
    subsequentDeparture: type === 'micro-mission',
    submitted: 0,
    previousProgress: type === 'self-ghost' ? Math.min(2, totalQuestions) : 0,
  };
}

export function validateSimulation(input: SimulatorInput, totalQuestions: number) {
  if (!Number.isFinite(input.awaySeconds) || input.awaySeconds < 0 || input.awaySeconds > 120) return 'Set time away between 0 and 120 seconds.';
  if (!Number.isInteger(input.distractions) || input.distractions < 0 || input.distractions > 10) return 'Use a whole number from 0 to 10 for qualifying interruptions.';
  if (input.awaySeconds >= 5 && input.distractions === 0) return 'Include this return in the qualifying interruption count.';
  const earlierDistractions = input.distractions - Number(input.awaySeconds >= 5);
  if ((input.visibleInactivity || input.subsequentDeparture) && earlierDistractions < 1) return 'A previous reminder requires at least one earlier qualifying interruption.';
  if ([input.submitted, input.previousProgress].some(count => !Number.isInteger(count) || count < 0 || count > totalQuestions)) return `Use whole question counts between 0 and ${totalQuestions}.`;
  return null;
}

type SimulationSession = Pick<InterventionDecisionInput, 'taskType' | 'reminderTone' | 'completionGoal' | 'totalQuestions' | 'remainingSessionSeconds'>;

export function evaluateSimulation(input: SimulatorInput, session: SimulationSession) {
  const elapsed = Math.max(input.awaySeconds + (input.visibleInactivity ? 15 : 0), 1);
  const now = elapsed * 1000;
  return decideIntervention({
    ...session,
    mode: 'demo', reminderMethod: input.method, sessionStartedAt: 0, now,
    returnedToTask: true, returnEventId: 'simulation', reminderEnabled: true, deliveredReturnEventIds: [],
    interruptionSeconds: input.awaySeconds, qualifyingDistractionCount: input.distractions,
    previousReminder: input.visibleInactivity || input.subsequentDeparture ? {
      deliveredAt: 0, visibleInactivityMet: input.visibleInactivity, subsequentlyLeft: input.subsequentDeparture,
    } : undefined,
    earlierSessions: input.history ? [{
      sessionId: 'sim-history', taskType: session.taskType, elapsedSeconds: elapsed,
      submittedQuestions: input.previousProgress, recordedAt: -86_400_000,
    }] : [],
    submittedQuestions: input.submitted,
  });
}
