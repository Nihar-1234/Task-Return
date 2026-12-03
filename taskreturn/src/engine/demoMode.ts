import type { ParticipantFeedback, SessionResult } from '../types/results';
import type { SessionConfiguration } from '../types/session';

export const DEMO_PATHS = {
  home: '/demo', quick: '/demo/quick', customize: '/demo/customize', gallery: '/demo/interventions',
  inspector: '/demo/interventions#decision-inspector', journey: '/results', researcher: '/researcher/dashboard?environment=synthetic&source=demo',
} as const;

export interface DemoVisitorState {
  activeSession: SessionConfiguration | null;
  sessionResult: SessionResult | null;
  feedback: ParticipantFeedback | null;
  visitorHistory: string[];
  simulationActive: boolean;
  resetCount: number;
}

export function emptyDemoVisitorState(resetCount = 0): DemoVisitorState {
  return { activeSession: null, sessionResult: null, feedback: null, visitorHistory: [], simulationActive: false, resetCount };
}

export function resetDemoVisitorState(state: DemoVisitorState): DemoVisitorState {
  return emptyDemoVisitorState(state.resetCount + 1);
}

export function createQuickDemoSession(now = Date.now(), id = crypto.randomUUID()): SessionConfiguration {
  return {
    sessionId: id, mode: 'demo', sessionNumber: 1, taskType: 'reading', taskForm: 'demo-reading',
    reminderMethod: 'adaptive', reminderTone: 'encouraging', completionGoal: 2, totalQuestions: 2,
    sessionDurationMinutes: 3, consentStatus: true, createdAt: new Date(now).toISOString(),
  };
}

export function presenterShortcutAllowed(target: EventTarget | null) {
  const element = target as HTMLElement | null;
  return !element || (!['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName) && !element.isContentEditable);
}

export const demoShortcutDestination: Record<string, string> = {
  h: DEMO_PATHS.home, d: DEMO_PATHS.quick, i: DEMO_PATHS.gallery,
  a: DEMO_PATHS.inspector, j: DEMO_PATHS.journey, r: DEMO_PATHS.researcher,
};

export class CleanupRegistry {
  private cleanups = new Set<() => void>();
  add(cleanup: () => void) { this.cleanups.add(cleanup); return cleanup; }
  flush() { const pending = [...this.cleanups]; this.cleanups.clear(); pending.forEach(cleanup => cleanup()); }
  get size() { return this.cleanups.size; }
}
