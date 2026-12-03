import type { TaskType } from '../types/session';

export interface SessionHistoryRecord {
  sessionId: string;
  participantCode?: string;
  taskType: TaskType;
  taskForm: string;
  completedAt: number;
  submittedQuestions: number;
  questionSubmissions: Array<{ questionIndex: number; elapsedSeconds: number }>;
  elapsedTaskSeconds: number;
  completed: boolean;
  source: 'research' | 'demo' | 'simulated';
}

export interface SessionHistoryRepository {
  save(record: SessionHistoryRecord): void;
  list(source?: SessionHistoryRecord['source']): SessionHistoryRecord[];
  clear(source?: SessionHistoryRecord['source']): void;
  findMostRecentEligible(input: { participantCode?: string; taskType: TaskType; elapsedSeconds: number; source: SessionHistoryRecord['source'] }): SessionHistoryRecord | undefined;
}

export function createSessionHistoryRepository(): SessionHistoryRepository {
  const records: SessionHistoryRecord[] = [];
  return {
    save(record) { records.push({ ...record, questionSubmissions: record.questionSubmissions.map(item => ({ ...item })) }); },
    list(source) { return records.filter(record => !source || record.source === source).sort((a, b) => b.completedAt - a.completedAt); },
    clear(source) { for (let index = records.length - 1; index >= 0; index -= 1) if (!source || records[index].source === source) records.splice(index, 1); },
    findMostRecentEligible(input) {
      return records
        .filter(record => record.source === input.source && record.completed && record.taskType === input.taskType && record.participantCode === input.participantCode && record.elapsedTaskSeconds >= input.elapsedSeconds)
        .sort((a, b) => b.completedAt - a.completedAt)[0];
    },
  };
}

export function progressAtEquivalentTime(record: SessionHistoryRecord, elapsedSeconds: number): number {
  return record.questionSubmissions.filter(submission => submission.elapsedSeconds <= elapsedSeconds).length;
}
