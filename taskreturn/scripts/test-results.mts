import assert from 'node:assert/strict';
import { calculateResultsMetrics, feedbackEligible, formatDuration, mapTimelineTime } from '../src/utils/resultsMetrics.ts';
const result = { session: {} as never, startedAt: 0, endedAt: 100, durationSeconds: 100, events: [], submittedQuestions: 2, totalQuestions: 4, correctAnswers: 1, goalReached: false, interventionRecords: [{ recoverySeconds: 2 }, { recoverySeconds: 4 }, { recoverySeconds: undefined }] as never[], simulatedEvents: 0 };
const metrics = calculateResultsMetrics(result);
assert.equal(metrics.meanRecovery, 3);
assert.equal(metrics.medianRecovery, 3);
assert.equal(metrics.completionRate, .5);
assert.equal(metrics.accuracy, .5);
assert.equal(mapTimelineTime(50, 100), .5);
assert.equal(mapTimelineTime(4, 0), 0);
assert.equal(feedbackEligible(result), true);
assert.equal(feedbackEligible({ ...result, interventionRecords: [] }), false);
assert.equal(formatDuration(6.6), '6.6s');
assert.equal(formatDuration(60.2), '1m 0.2s');
const event = (durationSeconds: number, simulated = false) => ({
  id: String(durationSeconds), label: 'Tab returned', kind: 'activity', time: 0,
  elapsedSeconds: 0, detail: '', durationSeconds, simulated,
});
const measured = calculateResultsMetrics({ ...result, events: [event(3.2), event(3.4), event(40, true)] });
assert.equal(measured.totalAway.toFixed(1), '6.6');
assert.equal(measured.qualifyingCount, 0);
assert.equal(measured.qualifyingAway, 0);
assert.equal(calculateResultsMetrics({ ...result, events: [event(4.999), event(5)] }).qualifyingCount, 1);
console.log('results metrics: 14 assertions passed');
