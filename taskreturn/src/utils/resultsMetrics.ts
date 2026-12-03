import type { SessionResult, SessionResultEvent } from '../types/results';

export function formatDuration(seconds: number, precision = 1): string {
  const rounded = Number(Math.max(0, seconds).toFixed(precision));
  if (rounded < 60) return `${rounded.toFixed(precision)}s`;
  const remainder = (rounded % 60).toFixed(precision);
  return `${Math.floor(rounded / 60)}m ${remainder}s`;
}

export function awayDuration(event: SessionResultEvent): number {
  return event.durationSeconds ?? Number(event.detail.match(/Away for ([\d.]+)/)?.[1] ?? 0);
}

export function calculateResultsMetrics(result: SessionResult) {
  const recoveries = result.interventionRecords.flatMap(record => record.simulated || record.recoverySeconds === undefined ? [] : [record.recoverySeconds]);
  const sorted = [...recoveries].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const interruptions = result.events.filter(event => !event.simulated && event.label === 'Tab returned').map(awayDuration);
  return {
    meanRecovery: recoveries.length ? recoveries.reduce((sum, value) => sum + value, 0) / recoveries.length : null,
    medianRecovery: sorted.length ? (sorted[middle] + sorted[Math.floor((sorted.length - 1) / 2)]) / 2 : null,
    completionRate: result.totalQuestions ? result.submittedQuestions / result.totalQuestions : 0,
    accuracy: result.submittedQuestions ? result.correctAnswers / result.submittedQuestions : null,
    totalAway: interruptions.reduce((total, seconds) => total + seconds, 0),
    qualifyingCount: interruptions.filter(seconds => seconds >= 5).length,
    qualifyingAway: interruptions.filter(seconds => seconds >= 5).reduce((total, seconds) => total + seconds, 0),
  };
}
export function mapTimelineTime(elapsedSeconds: number, durationSeconds: number): number { return durationSeconds > 0 ? Math.min(1, Math.max(0, elapsedSeconds / durationSeconds)) : 0; }
export function feedbackEligible(result: SessionResult): boolean { return result.interventionRecords.some(record => !record.simulated); }
