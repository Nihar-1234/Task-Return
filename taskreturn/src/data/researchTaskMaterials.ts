import type { TaskType } from '../types/session';
import type { WorkspaceQuestion } from './workspaceTasks';

export type MaterialStatus = 'Draft' | 'Ready for pilot' | 'Pilot reviewed' | 'Researcher approved';
export type QuestionCategory = 'factual' | 'inference' | 'ordering' | 'route' | 'if-then';

export interface ResearchQuestion extends WorkspaceQuestion {
  category: QuestionCategory;
  explanation: string;
  passageId?: string;
  validation?: { kind: 'ordering'; constraints: [string, string][] } |
    { kind: 'route'; edges: [string, string][]; start: string; end: string } |
    { kind: 'if-then'; premise: string; conclusion: string };
}

export interface ResearchPassage {
  id: string;
  title: string;
  eyebrow: string;
  paragraphs: string[];
}

export interface ResearchTaskMaterial {
  id: 'reading-form-1' | 'reading-form-2' | 'problem-form-1' | 'problem-form-2';
  version: string;
  title: string;
  taskType: TaskType;
  status: MaterialStatus;
  passages?: ResearchPassage[];
  questions: ResearchQuestion[];
}

const reading1Passages: ResearchPassage[] = [
  {
    id: 'r1-p1', title: 'The Quiet Infrastructure of Backups', eyebrow: 'PASSAGE 01 · DIGITAL RESILIENCE',
    paragraphs: [
      'A backup is a separate copy of information made so that a damaged, lost, or altered original can be restored. The word separate matters. A duplicate folder on the same laptop may be convenient, but it can disappear with the original if the device is stolen or its storage fails. Reliable plans therefore place copies on another device, in a remote service, or in both places. Many organizations follow a “3-2-1” pattern: three copies of important information, stored on two kinds of media, with one copy kept away from the primary location.',
      'Not every backup records the same amount of data. A full backup copies the entire selected collection. An incremental backup records only changes made since the most recent backup of any kind, so it is usually quick and compact. A differential backup records changes since the latest full backup; it grows larger each day but can be simpler to restore than a long chain of incremental copies. Schedules often combine these methods. A weekly full copy and daily incremental copies, for example, balance storage use with recovery speed.',
      'Automation reduces the chance that a busy person will forget to create a copy, but automation does not prove that the copy is usable. Files can be excluded by a mistaken rule, credentials can expire, and corrupted data can be copied successfully. For this reason, careful operators inspect logs and conduct restoration tests. A restoration test retrieves selected files into a safe location and confirms that they open correctly. The test evaluates the recovery process rather than merely the copy process.',
      'Security also shapes backup design. Copies may contain the same confidential material as the original, so they require access controls and encryption. Retention rules determine how long older versions remain available. Keeping versions can help when an error is discovered weeks later, but keeping everything forever increases cost and exposure. A sound plan identifies which information matters, how quickly it must be restored, how much loss is tolerable, and who is authorized to perform a recovery. The goal is not to collect copies; it is to make dependable recovery possible when ordinary systems fail.',
    ],
  },
  {
    id: 'r1-p2', title: 'How Packets Find Their Way', eyebrow: 'PASSAGE 02 · NETWORK SYSTEMS',
    paragraphs: [
      'When a message travels across a network, it is commonly divided into smaller units called packets. Each packet carries a portion of the message along with control information, including source and destination addresses. Splitting a message allows many conversations to share the same communication links. It also means that a sender can retransmit a missing piece instead of sending the entire message again. The packets do not necessarily follow one physical path, and they may arrive in a different order from the one in which they were sent.',
      'Routers move packets between networks. At each step, a router examines the destination address and consults a forwarding table. That table does not describe every future step; it identifies an appropriate next hop. Routing protocols help routers learn which destinations can be reached and update paths when the network changes. A path with fewer hops is not automatically best. Capacity, delay, policy, and reliability may all influence the decision. If a link becomes unavailable, routing information can converge on an alternative path.',
      'At the receiving system, transport rules determine how the pieces are handled. A reliable transport protocol numbers data, detects missing segments, requests retransmission, and presents the reassembled stream to the application. Other applications value timeliness more than perfect delivery. A live voice call may tolerate a small lost packet because waiting for a late retransmission would interrupt the conversation. This is why different applications can use different transport behavior while relying on the same underlying network.',
      'Packets also face limits. Every link has a maximum frame size, and oversized packets may need to be divided or avoided through size discovery. Congestion occurs when traffic reaches a link or device faster than it can be handled. Queues briefly absorb bursts, but long queues add delay and may eventually discard packets. End systems respond by adjusting how quickly they send. The network is therefore not a single conveyor belt. It is a coordinated system in which independent devices make local decisions, endpoints check outcomes, and applications choose the balance between speed and reliability that their communication requires.',
    ],
  },
];

const reading2Passages: ResearchPassage[] = [
  {
    id: 'r2-p1', title: 'Compression Without Guesswork', eyebrow: 'PASSAGE 01 · DATA REPRESENTATION',
    paragraphs: [
      'Data compression represents information with fewer bits. The central opportunity is repetition or predictability: if a pattern occurs often, a shorter representation can stand for it. A simple run-length method might store a long sequence of identical values as the value plus a count. Dictionary methods replace recurring strings with references, while statistical methods give shorter codes to common symbols and longer codes to rare ones. The compressed file also needs enough structure for a decoder to reverse the representation.',
      'Lossless compression reconstructs the original exactly. It is essential when a changed character could alter a program, financial record, or scientific measurement. Text archives and executable files therefore use lossless methods. Lossy compression deliberately removes or approximates information judged less important to perception. Photographs, music, and video can often become much smaller because human vision and hearing do not respond equally to every detail. Greater compression may introduce visible blocks, ringing edges, or muffled sound, so the chosen setting is a tradeoff rather than a free reduction.',
      'A file is not guaranteed to shrink. Information that is already compressed or highly irregular offers little predictable structure. Trying to compress it again can add headers and make it slightly larger. Compression speed also matters. An archival process may spend more computation to achieve a smaller result because it runs once and stores the result for years. A live video conversation needs rapid encoding and decoding even if a slower method could save more space.',
      'Designers evaluate more than the final byte count. They consider decoding resources, error behavior, compatibility, and the ability to seek to a chosen point. A format built from one long dependency chain may compress well but require earlier data before a later segment can be decoded. Independent blocks improve random access and can limit the damage caused by an error, although each block adds some overhead. Compression is thus a system decision. The useful question is not simply “How small can this become?” but “Which representation preserves the required information, operates within available time and memory, and remains practical for the people and tools that must use it?”',
    ],
  },
  {
    id: 'r2-p2', title: 'Detecting Errors in Motion', eyebrow: 'PASSAGE 02 · RELIABLE COMMUNICATION',
    paragraphs: [
      'Digital communication can be disturbed by electrical noise, weak signals, damaged storage, or faulty equipment. Error-detection methods add carefully calculated check information to the original data. The receiver performs the same calculation and compares the result. A mismatch shows that the received pattern is not the one the check information describes. Detection does not always identify which bit changed, and it does not automatically repair the data, but it provides evidence that the data should not be trusted without another action.',
      'A parity bit is a small example. It is selected so that the total number of one-bits is even or odd. One flipped bit changes the parity and is detected, while some combinations of multiple changes can escape notice. Checksums combine groups of bits through arithmetic. Cyclic redundancy checks treat a block as a polynomial and record a remainder after division by a selected generator. Carefully selected generators detect common patterns, including many burst errors in which several neighboring bits are affected.',
      'Systems respond to detected errors in different ways. A storage controller may use an error-correcting code with enough redundant information to reconstruct certain damaged bits. A reliable network protocol may discard the damaged unit and request another copy. A real-time stream may skip the unit and conceal the gap because a retransmission would arrive too late. The response depends on whether exactness, delay, bandwidth, or continuity is most important for the application.',
      'No finite check can distinguish every possible corrupted message from every valid message. Stronger checks make undetected errors less likely, but they consume additional bits and computation. Engineers therefore select protection in relation to risk. A short control command may receive strong protection because one altered bit could cause a serious action. A large media stream may combine checks with sequence numbers so that losses and corruption are both recognized. Layering is common: storage, network links, transport protocols, and applications can each perform checks suited to their responsibilities. Their checks are not pointless duplication; they cover different boundaries and failure modes in a system where reliability emerges from several coordinated safeguards.',
    ],
  },
];

const q = (id: string, passageId: string, category: 'factual' | 'inference', prompt: string, choices: string[], correctIndex: number, explanation: string): ResearchQuestion => ({ id, passageId, category, prompt, choices, correctIndex, explanation });

const readingForm1: ResearchTaskMaterial = { id: 'reading-form-1', version: '1.0', title: 'Resilient Information Systems', taskType: 'reading', status: 'Draft', passages: reading1Passages, questions: [
  q('r1q1','r1-p1','factual','Why is a duplicate folder on the same laptop not necessarily a reliable backup?',['It cannot contain documents','It can be lost with the original device','It always expires after one week','It prevents incremental copies'],1,'A failure or theft affecting the laptop can remove both folders.'),
  q('r1q2','r1-p1','factual','What does a restoration test primarily confirm?',['That selected files can be recovered and opened','That every file has been encrypted','That full backups are always smaller','That credentials never expire'],0,'A restoration test exercises retrieval and confirms usable recovered files.'),
  q('r1q3','r1-p1','inference','Why might an organization avoid keeping every backup version forever?',['Old versions cannot be restored','Retention increases cost and possible exposure','Automation works only with recent files','Remote services reject versioned copies'],1,'The passage connects indefinite retention with greater cost and security exposure.'),
  q('r1q4','r1-p1','inference','Which plan best reflects the passage’s central recommendation?',['Make many copies without testing them','Copy only files that have already failed','Define recovery needs, protect copies, and test restoration','Store all copies beside the original device'],2,'The passage frames backup as a tested, protected recovery capability.'),
  q('r1q5','r1-p2','factual','What does a router’s forwarding table normally identify?',['The complete path every packet will take','An appropriate next hop toward a destination','The contents of the application message','The final order of arriving packets'],1,'The table guides the router to a next hop rather than describing every future step.'),
  q('r1q6','r1-p2','factual','Why may a live voice call avoid retransmitting a late packet?',['Voice packets contain no addresses','Waiting could disrupt the conversation','Routers cannot forward repeated data','All voice communication is lossless'],1,'Timeliness can matter more than perfect delivery in a live conversation.'),
  q('r1q7','r1-p2','inference','If a low-hop path is badly congested, what is most consistent with the passage?',['It must still be selected','A different path may provide better performance','The destination address should be removed','The message must become a single packet'],1,'Route quality can depend on capacity, delay, policy, and reliability—not hop count alone.'),
  q('r1q8','r1-p2','inference','What broader idea links routers, endpoints, and applications in the passage?',['One device centrally controls every decision','Reliability and speed emerge from coordinated roles','Packets always remain on one physical path','Applications perform no network-related choices'],1,'Local forwarding, endpoint checking, and application tradeoffs cooperate to provide communication.'),
] };

const readingForm2: ResearchTaskMaterial = { id: 'reading-form-2', version: '1.0', title: 'Efficient and Reliable Data', taskType: 'reading', status: 'Draft', passages: reading2Passages, questions: [
  q('r2q1','r2-p1','factual','Which type of compression reconstructs the original exactly?',['Lossless compression','Lossy compression','Perceptual approximation','Repeated compression'],0,'Lossless methods reproduce every original bit.'),
  q('r2q2','r2-p1','factual','Why can compressing an already compressed file make it larger?',['It changes every symbol into an image','It may add structure where little redundancy remains','It removes all headers from the file','It always duplicates the original data'],1,'Headers or other structure can add bytes when no useful patterns remain.'),
  q('r2q3','r2-p1','inference','Why might an archival system accept slow compression?',['Archives must be decoded continuously','More processing may be worthwhile for long-term storage savings','Slow methods always improve image quality','Archive files contain no repeated patterns'],1,'A one-time computation can be justified when a compact result will be stored for years.'),
  q('r2q4','r2-p1','inference','Which choice best follows the passage’s design approach?',['Always select the smallest possible file','Balance fidelity, resources, access needs, and compatibility','Use lossy methods for programs','Place all data in one dependency chain'],1,'Compression is presented as a multi-constraint system decision.'),
  q('r2q5','r2-p2','factual','What does a receiver learn from a mismatched error check?',['The data should not be trusted without further action','The exact damaged bit in every case','The sender has stopped transmitting','The message has been repaired automatically'],0,'A mismatch detects inconsistency but does not necessarily locate or repair it.'),
  q('r2q6','r2-p2','factual','Which method is described as using a polynomial remainder?',['Parity','A cyclic redundancy check','A sequence number','Media concealment'],1,'The passage defines CRCs through polynomial division and a recorded remainder.'),
  q('r2q7','r2-p2','inference','Why could a control command need stronger protection than some media data?',['Commands are always longer','A small change could trigger a serious action','Media cannot use checksums','Control systems contain no storage'],1,'Consequences influence how much protection is appropriate.'),
  q('r2q8','r2-p2','inference','Why can checks at several system layers be useful?',['Each layer covers different boundaries and failure modes','Every layer sees identical errors','Layering guarantees that errors never occur','Only applications can calculate checks'],0,'The layers provide complementary safeguards at distinct boundaries.'),
] };

const pq = (id: string, category: 'ordering' | 'route' | 'if-then', prompt: string, choices: string[], correctIndex: number, explanation: string, validation: ResearchQuestion['validation']): ResearchQuestion => ({ id, category, prompt, choices, correctIndex, explanation, validation });

const problemForm1: ResearchTaskMaterial = { id: 'problem-form-1', version: '1.0', title: 'Systems Reasoning Matrix I', taskType: 'problem-solving', status: 'Draft', questions: [
  pq('p1q1','ordering','Archive must occur before Review, and Review before Release. Which order is valid?',['Review → Archive → Release','Archive → Review → Release','Release → Archive → Review','Archive → Release → Review'],1,'The only order satisfying both precedence constraints is Archive, Review, Release.',{kind:'ordering',constraints:[['Archive','Review'],['Review','Release']]}),
  pq('p1q2','ordering','Calibrate precedes Sample. Label follows Sample. Which order is valid?',['Sample → Calibrate → Label','Label → Sample → Calibrate','Calibrate → Sample → Label','Calibrate → Label → Sample'],2,'Calibration must be first and labeling must follow sampling.',{kind:'ordering',constraints:[['Calibrate','Sample'],['Sample','Label']]}),
  pq('p1q3','ordering','Plan is before Build; Test is after Build; Publish is after Test. Choose the valid sequence.',['Plan → Build → Test → Publish','Build → Plan → Publish → Test','Plan → Test → Build → Publish','Publish → Plan → Build → Test'],0,'The constraints form one chain from Plan through Publish.',{kind:'ordering',constraints:[['Plan','Build'],['Build','Test'],['Test','Publish']]}),
  pq('p1q4','ordering','Intake precedes Sort. Store follows Verify, and Verify follows Sort. Which sequence works?',['Sort → Intake → Verify → Store','Intake → Verify → Sort → Store','Intake → Sort → Verify → Store','Store → Verify → Sort → Intake'],2,'All four steps follow the required precedence chain.',{kind:'ordering',constraints:[['Intake','Sort'],['Sort','Verify'],['Verify','Store']]}),
  pq('p1q5','route','Allowed links are A–B, B–D, A–C, and C–E. Which route reaches D from A?',['A → C → E','A → B → D','A → D','A → C → D'],1,'A–B and B–D are the two permitted links to D.',{kind:'route',edges:[['A','B'],['B','D'],['A','C'],['C','E']],start:'A',end:'D'}),
  pq('p1q6','route','Allowed links are J–K, K–M, J–L, L–N, and N–M. Which route from J to M is valid?',['J → L → M','J → K → M','J → M','J → K → N'],1,'J–K and K–M are both listed links.',{kind:'route',edges:[['J','K'],['K','M'],['J','L'],['L','N'],['N','M']],start:'J',end:'M'}),
  pq('p1q7','if-then','If the gateway is verified, access opens. The gateway is verified. What follows?',['Access opens','Access closes','The gateway is removed','No conclusion follows'],0,'Modus ponens applies: the condition is met, so access opens.',{kind:'if-then',premise:'gateway verified',conclusion:'access opens'}),
  pq('p1q8','if-then','If a packet fails validation, it is rejected. This packet was not rejected. What follows?',['It definitely failed validation','It did not fail validation','Validation was skipped','Nothing can be inferred'],1,'By contraposition, a packet not rejected did not fail validation under the stated rule.',{kind:'if-then',premise:'packet fails validation',conclusion:'packet rejected'}),
] };

const problemForm2: ResearchTaskMaterial = { id: 'problem-form-2', version: '1.0', title: 'Systems Reasoning Matrix II', taskType: 'problem-solving', status: 'Draft', questions: [
  pq('p2q1','ordering','Collect precedes Clean, and Clean precedes Analyze. Which order is valid?',['Analyze → Clean → Collect','Collect → Analyze → Clean','Collect → Clean → Analyze','Clean → Collect → Analyze'],2,'The required chain is Collect, Clean, Analyze.',{kind:'ordering',constraints:[['Collect','Clean'],['Clean','Analyze']]}),
  pq('p2q2','ordering','Unlock occurs before Inspect. Seal occurs after Inspect. Which order is valid?',['Unlock → Inspect → Seal','Inspect → Unlock → Seal','Seal → Unlock → Inspect','Unlock → Seal → Inspect'],0,'Unlock must be first and Seal must be last.',{kind:'ordering',constraints:[['Unlock','Inspect'],['Inspect','Seal']]}),
  pq('p2q3','ordering','Draft is before Approve; Encode follows Approve; Send follows Encode. Choose the valid order.',['Approve → Draft → Encode → Send','Draft → Approve → Send → Encode','Draft → Approve → Encode → Send','Send → Encode → Approve → Draft'],2,'Every adjacent pair satisfies the required chain.',{kind:'ordering',constraints:[['Draft','Approve'],['Approve','Encode'],['Encode','Send']]}),
  pq('p2q4','ordering','Map precedes Route. Route precedes Dispatch. Confirm follows Dispatch. Which sequence works?',['Map → Route → Dispatch → Confirm','Route → Map → Confirm → Dispatch','Map → Dispatch → Route → Confirm','Confirm → Map → Route → Dispatch'],0,'The four constraints produce the displayed sequence.',{kind:'ordering',constraints:[['Map','Route'],['Route','Dispatch'],['Dispatch','Confirm']]}),
  pq('p2q5','route','Allowed links are P–Q, Q–T, P–R, R–S, and S–T. Which route reaches T from P using exactly two links?',['P → R → S → T','P → Q → T','P → T','P → Q → S'],1,'P–Q and Q–T form the only listed two-link route.',{kind:'route',edges:[['P','Q'],['Q','T'],['P','R'],['R','S'],['S','T']],start:'P',end:'T'}),
  pq('p2q6','route','Allowed links are U–V, V–X, U–W, and W–Y. Which route reaches Y from U?',['U → V → Y','U → W → Y','U → Y','U → V → X → Y'],1,'Both U–W and W–Y are permitted.',{kind:'route',edges:[['U','V'],['V','X'],['U','W'],['W','Y']],start:'U',end:'Y'}),
  pq('p2q7','if-then','If the sensor detects heat, the alarm sounds. The alarm did not sound. What follows?',['The sensor detected heat','The sensor did not detect heat','The alarm is louder','No rule was given'],1,'The contrapositive of the rule supports that heat was not detected.',{kind:'if-then',premise:'sensor detects heat',conclusion:'alarm sounds'}),
  pq('p2q8','if-then','If the key is valid, the panel turns green. The key is valid. What follows?',['The panel turns green','The key becomes invalid','The panel turns red','No conclusion follows'],0,'The stated condition is met, so the specified outcome follows.',{kind:'if-then',premise:'key valid',conclusion:'panel green'}),
] };

export const researchTaskMaterials: ResearchTaskMaterial[] = [readingForm1, readingForm2, problemForm1, problemForm2];

const aliases: Record<string, ResearchTaskMaterial['id']> = {
  'reading-form-a': 'reading-form-1', 'reading-form-b': 'reading-form-2',
  'reasoning-form-a': 'problem-form-1', 'reasoning-form-b': 'problem-form-2',
};

export function getResearchTaskMaterial(id: string) {
  const canonical = aliases[id] ?? id;
  return researchTaskMaterials.find(material => material.id === canonical);
}

export function validateResearchTaskMaterial(material: ResearchTaskMaterial): string[] {
  const errors: string[] = [];
  if (material.questions.length !== 8) errors.push('Material must contain exactly eight questions.');
  if (new Set(material.questions.map(question => question.id)).size !== material.questions.length) errors.push('Question IDs must be unique.');
  for (const question of material.questions) {
    if (question.choices.length !== 4 || question.correctIndex < 0 || question.correctIndex > 3) errors.push(`${question.id} has an invalid answer key.`);
    if (!question.explanation.trim()) errors.push(`${question.id} needs an explanation.`);
  }
  if (material.taskType === 'reading') {
    if (material.passages?.length !== 2) errors.push('Reading forms require two passages.');
    for (const passage of material.passages ?? []) {
      const words = passage.paragraphs.join(' ').trim().split(/\s+/).length;
      if (words < 300 || words > 500) errors.push(`${passage.id} must be approximately 400 words.`);
      const questions = material.questions.filter(question => question.passageId === passage.id);
      if (questions.length !== 4 || questions.filter(question => question.category === 'factual').length !== 2 || questions.filter(question => question.category === 'inference').length !== 2) errors.push(`${passage.id} requires two factual and two inference questions.`);
    }
  } else {
    const expected: Record<string, number> = { ordering: 4, route: 2, 'if-then': 2 };
    for (const [category, count] of Object.entries(expected)) if (material.questions.filter(question => question.category === category).length !== count) errors.push(`Problem form requires ${count} ${category} questions.`);
    if (material.questions.some(question => !question.validation)) errors.push('Every problem question needs deterministic validation metadata.');
  }
  return errors;
}
