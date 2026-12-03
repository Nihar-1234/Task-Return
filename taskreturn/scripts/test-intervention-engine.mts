import assert from 'node:assert/strict';
import { decideIntervention } from '../src/engine/interventionEngine.ts';
import { evaluateSimulation, interventionPreset, validateSimulation } from '../src/engine/interventionSimulation.ts';

const base = (overrides: Record<string, unknown> = {}) => ({
  mode: 'demo' as const, reminderMethod: 'adaptive' as const, reminderTone: 'neutral' as const,
  sessionStartedAt: 0, now: 180_000, returnedToTask: true, returnEventId: 'return-1', interruptionSeconds: 5,
  qualifyingDistractionCount: 1, reminderEnabled: true, deliveredReturnEventIds: [], earlierSessions: [],
  taskType: 'reading' as const, completionGoal: 3, submittedQuestions: 1, totalQuestions: 4, remainingSessionSeconds: 100,
  ...overrides,
});

assert.equal(decideIntervention(base({ interruptionSeconds: 4.999 })).type, null);
assert.equal(decideIntervention(base()).type, 'nudge');
assert.equal(decideIntervention(base({ interruptionSeconds: 30 })).type, 'time-mirror');
assert.equal(decideIntervention(base({ qualifyingDistractionCount: 2 })).type, 'time-mirror');
assert.equal(decideIntervention(base({ qualifyingDistractionCount: 3, earlierSessions: [{ sessionId: 'old', taskType: 'reading', elapsedSeconds: 300, submittedQuestions: 3, recordedAt: 4 }] })).type, 'self-ghost');
assert.equal(decideIntervention(base({ qualifyingDistractionCount: 3, earlierSessions: [{ sessionId: 'old', taskType: 'problem-solving', elapsedSeconds: 300, submittedQuestions: 3, recordedAt: 4 }] })).type, 'time-mirror');
assert.equal(decideIntervention(base({ previousReminder: { deliveredAt: 1, visibleInactivityMet: true, subsequentlyLeft: true } })).type, 'micro-mission');
assert.equal(decideIntervention(base({ previousReminder: { deliveredAt: 1, visibleInactivityMet: true, subsequentlyLeft: true }, deliveredReturnEventIds: ['return-1'] })).type, null);
assert.equal(decideIntervention(base({ reminderMethod: 'fixed', interruptionSeconds: 90, qualifyingDistractionCount: 4 })).type, 'nudge');
assert.equal(decideIntervention(base({ mode: 'research', now: 119_000 })).type, null);
assert.equal(decideIntervention(base({ remainingSessionSeconds: 0 })).type, null);
assert.notEqual(decideIntervention(base({ submittedQuestions: 4, totalQuestions: 4, previousReminder: { deliveredAt: 1, visibleInactivityMet: true, subsequentlyLeft: true } })).type, 'micro-mission');
assert.equal(decideIntervention(base({ returnedToTask: false, interruptionSeconds: 60 })).type, null);
assert.equal(decideIntervention(base({ qualifyingDistractionCount: 3, interruptionSeconds: 35, earlierSessions: [{ sessionId: 'old', taskType: 'reading', elapsedSeconds: 300, submittedQuestions: 3, recordedAt: 4 }] })).type, 'self-ghost');
assert.equal(decideIntervention(base({ qualifyingDistractionCount: 3, interruptionSeconds: 35, previousReminder: { deliveredAt: 1, visibleInactivityMet: true, subsequentlyLeft: true }, earlierSessions: [{ sessionId: 'old', taskType: 'reading', elapsedSeconds: 300, submittedQuestions: 3, recordedAt: 4 }] })).type, 'micro-mission');
assert.equal(decideIntervention(base({ previousReminder: { deliveredAt: 1, visibleInactivityMet: false, subsequentlyLeft: true }, qualifyingDistractionCount: 2 })).type, 'time-mirror');
assert.equal(decideIntervention(base({ previousReminder: { deliveredAt: 1, visibleInactivityMet: true, firstTaskActionAt: 14999, subsequentlyLeft: false } })).type, 'nudge');
assert.equal(decideIntervention(base({ reminderMethod: 'fixed', previousReminder: { deliveredAt: 1, visibleInactivityMet: true, subsequentlyLeft: true }, qualifyingDistractionCount: 4, interruptionSeconds: 60 })).type, 'nudge');
assert.equal(decideIntervention(base({ deliveredReturnEventIds: ['return-1'] })).type, null);
console.log('intervention engine: 19 deterministic boundary and priority cases passed');

const simulatorSession = base({ totalQuestions: 2, completionGoal: 2 });
for (const type of ['nudge', 'time-mirror', 'self-ghost', 'micro-mission'] as const) {
  const preset = interventionPreset(type, simulatorSession.totalQuestions);
  assert.equal(validateSimulation(preset, simulatorSession.totalQuestions), null);
  assert.equal(evaluateSimulation(preset, simulatorSession).type, type);
  assert.equal(evaluateSimulation({ ...preset, method: 'fixed' }, simulatorSession).type, 'nudge');
}
const nudge = interventionPreset('nudge', 2);
assert.match(validateSimulation({ ...nudge, distractions: 0 }, 2) ?? '', /qualifying interruption count/);
assert.match(validateSimulation({ ...nudge, visibleInactivity: true }, 2) ?? '', /earlier qualifying interruption/);
assert.match(validateSimulation({ ...nudge, submitted: 1.5 }, 2) ?? '', /whole question counts/);
assert.equal(evaluateSimulation({ ...nudge, awaySeconds: 4, distractions: 0 }, simulatorSession).type, null);
console.log('adaptive simulator: four real-engine presets, fixed parity, and invalid or ineligible input checks passed');
