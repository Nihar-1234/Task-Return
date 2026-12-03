import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CleanupRegistry, createQuickDemoSession, demoShortcutDestination, DEMO_PATHS, emptyDemoVisitorState, presenterShortcutAllowed, resetDemoVisitorState } from '../src/engine/demoMode.ts';
import { createResearchRepository, protocolPhase, syntheticDataset } from '../src/engine/researchRepository.ts';
import { createSessionHistoryRepository, progressAtEquivalentTime } from '../src/engine/sessionHistory.ts';
import { formatDuration } from '../src/utils/resultsMetrics.ts';
import { WEBGL_FALLBACK_COPY } from '../src/utils/webgl.ts';

const quick = createQuickDemoSession(Date.UTC(2026, 10, 30), 'DEMO-TEST');
assert.deepEqual({ mode: quick.mode, type: quick.taskType, method: quick.reminderMethod, tone: quick.reminderTone, questions: quick.totalQuestions, minutes: quick.sessionDurationMinutes, consent: quick.consentStatus },
  { mode: 'demo', type: 'reading', method: 'adaptive', tone: 'encouraging', questions: 2, minutes: 3, consent: true });
assert.equal(quick.participantCode, undefined);

let visitor = { ...emptyDemoVisitorState(), activeSession: quick, visitorHistory: ['hidden', 'returned'], simulationActive: true };
for (let cycle = 0; cycle < 10; cycle++) {
  visitor = resetDemoVisitorState({ ...visitor, activeSession: createQuickDemoSession(cycle, `DEMO-${cycle}`), visitorHistory: [`visitor-${cycle}`], simulationActive: true });
  assert.equal(visitor.activeSession, null); assert.equal(visitor.sessionResult, null); assert.equal(visitor.feedback, null);
  assert.deepEqual(visitor.visitorHistory, []); assert.equal(visitor.simulationActive, false); assert.equal(visitor.resetCount, cycle + 1);
}

const cleanup = new CleanupRegistry(); let disposed = 0;
cleanup.add(() => disposed++); cleanup.add(() => disposed++); cleanup.flush(); cleanup.flush();
assert.equal(disposed, 2); assert.equal(cleanup.size, 0);

const repo = createResearchRepository(); const baseline = syntheticDataset().sessions[0].result!;
assert.equal(repo.record({ ...baseline, session: { ...baseline.session, mode: 'demo', participantCode: undefined, sessionId: 'DEMO-ISOLATION' }, interventionRecords: baseline.interventionRecords.map(record => ({ ...record, sessionId: 'DEMO-ISOLATION' })) }), true);
assert.equal(repo.read('demo').sessions.length, 1); repo.clearDemo();
assert.equal(repo.read('demo').sessions.length, 0); assert.equal(repo.read('synthetic').sessions.length, 40); assert.equal(repo.read('research').sessions.length, 0);

const history = createSessionHistoryRepository();
history.save({ sessionId:'older', participantCode:'P1', taskType:'reading', taskForm:'A', completedAt:10, submittedQuestions:2, questionSubmissions:[{questionIndex:0,elapsedSeconds:20},{questionIndex:1,elapsedSeconds:80}], elapsedTaskSeconds:100, completed:true, source:'demo' });
history.save({ sessionId:'newer', participantCode:'P1', taskType:'reading', taskForm:'B', completedAt:20, submittedQuestions:2, questionSubmissions:[{questionIndex:0,elapsedSeconds:10},{questionIndex:1,elapsedSeconds:70}], elapsedTaskSeconds:100, completed:true, source:'demo' });
history.save({ sessionId:'wrong-task', participantCode:'P1', taskType:'problem-solving', taskForm:'C', completedAt:30, submittedQuestions:2, questionSubmissions:[], elapsedTaskSeconds:100, completed:true, source:'demo' });
assert.equal(history.findMostRecentEligible({ participantCode:'P1', taskType:'reading', elapsedSeconds:60, source:'demo' })?.sessionId, 'newer');
assert.equal(progressAtEquivalentTime(history.list('demo').find(item => item.sessionId === 'newer')!, 60), 1);
assert.equal(history.findMostRecentEligible({ participantCode:'P2', taskType:'reading', elapsedSeconds:60, source:'demo' }), undefined);
history.clear('demo'); assert.equal(history.list('demo').length, 0);

const appSource = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const heroSource = readFileSync(new URL('../src/components/Hero.tsx', import.meta.url), 'utf8');
assert.match(appSource, /path="\/demo" element={<DemoPage\/>}/);
assert.match(appSource, /path="\/symposium" element={<Navigate to="\/demo" replace\/>}/);
assert.doesNotMatch(heroSource, /Symposium Mode/);
assert.equal((heroSource.match(/to="\/(?:demo|research\/setup)"/g) ?? []).length, 2);

assert.equal(protocolPhase(0), 'task-no-reminders'); assert.equal(protocolPhase(120), 'task-reminders-enabled'); assert.equal(protocolPhase(1080), 'feedback'); assert.equal(protocolPhase(1200), 'complete');
assert.equal(formatDuration(6.666), '6.7s'); assert.equal(formatDuration(65.2), '1m 5.2s');
assert.ok(WEBGL_FALLBACK_COPY.core.includes('controls remain active')); assert.ok(WEBGL_FALLBACK_COPY.journey.includes('event list')); assert.ok(WEBGL_FALLBACK_COPY.constellation.includes('participant'));
assert.equal(demoShortcutDestination.h, DEMO_PATHS.home); assert.equal(demoShortcutDestination.r, DEMO_PATHS.researcher);
assert.equal(presenterShortcutAllowed({ tagName: 'INPUT', isContentEditable: false } as unknown as EventTarget), false);
assert.equal(presenterShortcutAllowed({ tagName: 'DIV', isContentEditable: true } as unknown as EventTarget), false);
assert.equal(presenterShortcutAllowed({ tagName: 'BUTTON', isContentEditable: false } as unknown as EventTarget), true);
console.log('demo mode consolidation, 10-cycle isolation, cleanup, routing, history, fallback, lifecycle, and formatting checks passed');
