import type { InterventionDecision, InterventionDecisionInput } from '../types/intervention';
import { generateChallenge } from './challengeGenerator.ts';

const MIN_RETURN_SECONDS = 5;
const RESEARCH_REMINDER_DELAY_SECONDS = 120;

export function chooseEarlierSession(input: InterventionDecisionInput) {
  return input.earlierSessions
    .filter(session => session.taskType === input.taskType && session.sessionId !== input.returnEventId && session.elapsedSeconds >= Math.max(0, Math.floor((input.now - input.sessionStartedAt) / 1000)))
    .sort((a, b) => b.recordedAt - a.recordedAt)[0];
}

export function decideIntervention(input: InterventionDecisionInput): InterventionDecision {
  const checks = [
    { label: 'Returned to task', passed: input.returnedToTask, detail: input.returnedToTask ? 'Page is visible again' : 'Waiting for a visible return' },
    { label: 'Minimum interruption', passed: input.interruptionSeconds >= MIN_RETURN_SECONDS, detail: `${input.interruptionSeconds.toFixed(1)}s measured` },
    { label: 'Session active', passed: input.remainingSessionSeconds > 0, detail: input.remainingSessionSeconds > 0 ? 'Session timer is running' : 'Session has ended' },
    { label: 'Reminder window', passed: input.reminderEnabled && (input.mode === 'demo' || input.now - input.sessionStartedAt >= RESEARCH_REMINDER_DELAY_SECONDS * 1000), detail: input.mode === 'demo' ? 'Demo reminders enabled immediately' : 'Research reminder window checked' },
    { label: 'Return not already handled', passed: !input.deliveredReturnEventIds.includes(input.returnEventId), detail: input.deliveredReturnEventIds.includes(input.returnEventId) ? 'Duplicate return event' : 'New return event' },
  ];
  const eligible = checks.every(check => check.passed);
  if (!eligible) return { type: null, eligible: false, reason: 'Reminder eligibility is not satisfied', checks };
  if (input.reminderMethod === 'fixed') return { type: 'nudge', eligible: true, reason: 'Fixed condition: same gentle reminder for every qualifying return', checks };

  const microMission = input.previousReminder?.visibleInactivityMet && input.previousReminder.subsequentlyLeft;
  const challenge = generateChallenge(input);
  if (microMission && challenge) return { type: 'micro-mission', eligible: true, reason: 'Previous reminder was followed by visible inactivity and a subsequent departure', checks, challenge };

  const comparison = input.qualifyingDistractionCount >= 3 ? chooseEarlierSession(input) : undefined;
  if (comparison) return { type: 'self-ghost', eligible: true, reason: 'Three qualifying distractions and an earlier comparable session are available', checks, comparison };
  if (input.interruptionSeconds >= 30 || input.qualifyingDistractionCount >= 2) return { type: 'time-mirror', eligible: true, reason: input.interruptionSeconds >= 30 ? 'Current interruption reached thirty seconds' : 'At least two qualifying distractions occurred', checks };
  return { type: 'nudge', eligible: true, reason: 'No higher-priority adaptive condition applies', checks };
}
