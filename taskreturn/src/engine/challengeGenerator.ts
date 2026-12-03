import type { TaskType } from '../types/session';

export function generateChallenge(input: {
  taskType: TaskType;
  submittedQuestions: number;
  totalQuestions: number;
  completionGoal: number;
  remainingSessionSeconds: number;
}): string | null {
  const remaining = Math.max(0, input.totalQuestions - input.submittedQuestions);
  if (remaining === 0 || input.remainingSessionSeconds <= 0) return null;
  if (input.taskType === 'reading' && input.submittedQuestions === 0) return 'Read the next paragraph';
  if (input.taskType === 'problem-solving' && remaining === 1) return 'Resume the current problem';
  if (input.submittedQuestions < input.completionGoal) return 'Complete your next unanswered question';
  return 'Answer one more question';
}
