import { createContext, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { SessionConfiguration } from '../types/session';
import type { ParticipantFeedback, SessionResult } from '../types/results';

interface SessionContextValue {
  activeSession: SessionConfiguration | null;
  sessionResult: SessionResult | null;
  beginSession: (configuration: SessionConfiguration) => void;
  finalizeSession: (result: SessionResult) => void;
  saveFeedback: (feedback: ParticipantFeedback) => void;
  feedback: ParticipantFeedback | null;
  resetDemo: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [activeSession, setActiveSession] = useState<SessionConfiguration | null>(null);
  const [sessionResult, setSessionResult] = useState<SessionResult | null>(null);
  const [feedback, setFeedback] = useState<ParticipantFeedback | null>(null);
  const value = useMemo<SessionContextValue>(() => ({
    activeSession,
    sessionResult,
    feedback,
    beginSession(configuration) {
      setActiveSession(configuration);
      setSessionResult(null); setFeedback(null);
    },
    finalizeSession(result) {
      setSessionResult(previous => previous ?? result);
      setActiveSession(null);
    },
    saveFeedback(value) {
      setFeedback(value);
    },
    resetDemo() {
      setActiveSession(previous => previous?.mode === 'demo' ? null : previous);
      if (sessionResult?.session.mode === 'demo') { setSessionResult(null); setFeedback(null); }
      void import('../engine/researchRepository').then(({ researchRepository }) => researchRepository.clearDemo());
    },
  }), [activeSession, sessionResult, feedback]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) throw new Error('useSession must be used inside SessionProvider');
  return context;
}
