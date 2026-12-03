import { createContext, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { SessionConfiguration } from '../types/session';
import type { ParticipantFeedback, SessionResult } from '../types/results';

import { researchRepository } from '../engine/researchRepository';

interface SessionContextValue {
  demoSession: SessionConfiguration | null;
  researchSession: SessionConfiguration | null;
  activeSession: SessionConfiguration | null;
  sessionResult: SessionResult | null;
  beginSession: (configuration: SessionConfiguration) => void;
  finalizeSession: (result: SessionResult) => void;
  saveFeedback: (feedback: ParticipantFeedback) => void;
  feedback: ParticipantFeedback | null;
  demoResetCount: number;
  resetDemo: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [demoSession, setDemoSession] = useState<SessionConfiguration | null>(null);
  const [researchSession, setResearchSession] = useState<SessionConfiguration | null>(null);
  const [activeSession, setActiveSession] = useState<SessionConfiguration | null>(null);
  const [sessionResult, setSessionResult] = useState<SessionResult | null>(null);
  const [feedback, setFeedback] = useState<ParticipantFeedback | null>(null);
  const [demoResetCount, setDemoResetCount] = useState(0);
  const value = useMemo<SessionContextValue>(() => ({
    demoSession,
    researchSession,
    activeSession,
    sessionResult,
    feedback,
    demoResetCount,
    beginSession(configuration) {
      setActiveSession(configuration);
      setSessionResult(null); setFeedback(null);
      if (configuration.mode === 'demo') setDemoSession(configuration);
      else setResearchSession(configuration);
    },
    finalizeSession(result) {
      if (researchRepository.record(result)) setSessionResult(previous => previous ?? result);
    },
    saveFeedback(value) {
      if (sessionResult) researchRepository.feedback(sessionResult.session.sessionId, sessionResult.session.mode, value);
      setFeedback(value);
    },
    resetDemo() {
      setActiveSession(null); setDemoSession(null); setSessionResult(null); setFeedback(null);
      setDemoResetCount(value => value + 1);
      researchRepository.clearDemo();
    },
  }), [activeSession, demoSession, researchSession, sessionResult, feedback, demoResetCount]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) throw new Error('useSession must be used inside SessionProvider');
  return context;
}
