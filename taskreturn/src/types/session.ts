export type SessionMode = 'demo' | 'research';
export type TaskType = 'reading' | 'problem-solving';
export type ReminderMethod = 'fixed' | 'adaptive';
export type ReminderTone = 'neutral' | 'encouraging';
export type ResearchCondition = 'A' | 'B' | 'C' | 'D';
export type CounterbalanceOrder = 'ABDC' | 'BCAD' | 'CDBA' | 'DACB';

export interface SessionConfiguration {
  sessionId: string;
  mode: SessionMode;
  participantCode?: string;
  sessionNumber: number;
  assignedCondition?: ResearchCondition;
  taskType: TaskType;
  taskForm: string;
  reminderMethod: ReminderMethod;
  reminderTone: ReminderTone;
  completionGoal: number;
  totalQuestions: number;
  sessionDurationMinutes: number;
  consentStatus: boolean;
  createdAt: string;
}

export const CONDITION_MAP: Record<ResearchCondition, Pick<SessionConfiguration, 'taskType' | 'taskForm' | 'reminderMethod'>> = {
  A: { taskType: 'reading', taskForm: 'balanced reading form', reminderMethod: 'fixed' },
  B: { taskType: 'reading', taskForm: 'balanced reading form', reminderMethod: 'adaptive' },
  C: { taskType: 'problem-solving', taskForm: 'balanced problem form', reminderMethod: 'fixed' },
  D: { taskType: 'problem-solving', taskForm: 'balanced problem form', reminderMethod: 'adaptive' },
};

export const COUNTERBALANCE_ORDERS: CounterbalanceOrder[] = ['ABDC', 'BCAD', 'CDBA', 'DACB'];
