import type { InterventionType } from '../types/intervention';

const names: Record<InterventionType, string> = {
  nudge: 'The Nudge',
  'time-mirror': 'Time Mirror',
  'self-ghost': 'Self-Ghost',
  'micro-mission': 'Micro Mission',
};

export const interventionName = (type: InterventionType) => names[type];
