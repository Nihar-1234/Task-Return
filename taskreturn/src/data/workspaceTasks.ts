export interface WorkspaceQuestion {
  id: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
}

export interface ReadingTaskContent {
  eyebrow: string;
  title: string;
  readTime: string;
  paragraphs: string[];
  questions: WorkspaceQuestion[];
}

export const demoReadingTask: ReadingTaskContent = {
  eyebrow: 'FIELD NOTE 01 · URBAN ECOLOGY',
  title: 'Gardens Above the Street',
  readTime: '1 MIN READ',
  paragraphs: [
    'Across many cities, unused rooftops are becoming small gardens. Lightweight soil beds can support herbs, grasses, and flowering plants without changing the buildings below. The gardens soften hard skylines while creating pockets of habitat for bees and butterflies.',
    'Rooftop plants also shade the surfaces beneath them. On warm days, this can keep upper floors cooler and reduce the heat released back into surrounding streets. Most projects begin modestly, using hardy local plants and collecting rainwater in covered barrels.',
  ],
  questions: [
    { id: 'garden-purpose', prompt: 'Which benefit of rooftop gardens is described in the passage?', choices: ['They make buildings taller', 'They create habitat for pollinators', 'They replace city parks', 'They increase street traffic'], correctIndex: 1 },
    { id: 'garden-inference', prompt: 'Why might a project begin with hardy local plants?', choices: ['They are likely to suit local conditions', 'They always grow taller', 'They need heated soil', 'They attract fewer insects'], correctIndex: 0 },
  ],
};

export const demoLogicQuestions: WorkspaceQuestion[] = [
  { id: 'logic-route', prompt: 'A research packet must visit Archive before Review, and Review before Delivery. Which route is valid?', choices: ['Review → Archive → Delivery', 'Archive → Delivery → Review', 'Archive → Review → Delivery', 'Delivery → Review → Archive'], correctIndex: 2 },
  { id: 'logic-condition', prompt: 'If the sensor is active, the indicator glows. The sensor is active. What follows?', choices: ['The indicator glows', 'The sensor is offline', 'The route is blocked', 'No conclusion is possible'], correctIndex: 0 },
];
