import { useMemo, useState, type FormEvent } from 'react';
import { CheckCircle2, ClipboardCheck, FlaskConical, ShieldCheck } from 'lucide-react';
import { researchTaskMaterials, validateResearchTaskMaterial, type MaterialStatus } from '../../data/researchTaskMaterials';
import { researchRepository, type HumanReadinessKey } from '../../engine/researchRepository';

const materialStatuses: MaterialStatus[] = ['Draft', 'Ready for pilot', 'Pilot reviewed', 'Researcher approved'];

export function TaskMaterialLab({ onChange }: { onChange: () => void }) {
  const protocol = researchRepository.protocol();
  const [left, setLeft] = useState('reading-form-1');
  const [right, setRight] = useState('reading-form-2');
  const selected = [left, right].map(id => researchTaskMaterials.find(material => material.id === id)!);
  return <div className="rc-stack">
    <section className="rc-panel rc-lab-intro"><header><div><h2>Task Material Laboratory</h2><p>Research-only answer keys and validation evidence. Participants receive prompts and choices only.</p></div><FlaskConical size={28}/></header>
      <div className="rc-form"><label className="rc-field">Left comparison<select value={left} onChange={event => setLeft(event.target.value)}>{researchTaskMaterials.map(material => <option key={material.id} value={material.id}>{material.title}</option>)}</select></label><label className="rc-field">Right comparison<select value={right} onChange={event => setRight(event.target.value)}>{researchTaskMaterials.map(material => <option key={material.id} value={material.id}>{material.title}</option>)}</select></label></div>
    </section>
    <div className="rc-material-compare">{selected.map((material, panel) => {
      const errors = validateResearchTaskMaterial(material);
      const categories = Object.entries(material.questions.reduce<Record<string, number>>((counts, question) => {
        counts[question.category] = (counts[question.category] ?? 0) + 1;
        return counts;
      }, {}));
      return <section className="rc-panel rc-material" key={`${material.id}-${panel}`}><header><div><span className="rc-kicker">{material.id} · v{material.version}</span><h2>{material.title}</h2><p>{material.taskType} · 8 questions · {errors.length ? `${errors.length} validation issue(s)` : 'structure validated'}</p></div><CheckCircle2 className={errors.length ? 'is-muted' : 'is-valid'} size={25}/></header>
        <dl className="tr-form-categories" aria-label="Question categories">{categories.map(([category, count]) => <div key={category}><dt>{category}</dt><dd>{count}</dd></div>)}</dl>
        <label className="rc-field">Review status<select value={protocol.materialStatuses[material.id]} onChange={event => { researchRepository.setMaterialStatus(material.id, event.target.value as MaterialStatus); onChange(); }}>{materialStatuses.map(status => <option key={status}>{status}</option>)}</select></label>
        {material.passages?.map(passage => <details key={passage.id}><summary>{passage.title} · {passage.paragraphs.join(' ').trim().split(/\s+/).length} words</summary><p>{passage.paragraphs.join(' ')}</p></details>)}
        <div className="rc-question-audit">{material.questions.map((question, index) => <details key={question.id}><summary><span>{String(index + 1).padStart(2, '0')}</span>{question.category} · {question.prompt}</summary><ol type="A">{question.choices.map((choice, choiceIndex) => <li className={choiceIndex === question.correctIndex ? 'is-key' : ''} key={choice}>{choice}{choiceIndex === question.correctIndex && <strong> Answer key</strong>}</li>)}</ol><p><b>Rationale:</b> {question.explanation}</p>{question.validation && <code>{JSON.stringify(question.validation)}</code>}</details>)}</div>
      </section>;
    })}</div>
  </div>;
}

export function PilotLab({ onChange }: { onChange: () => void }) {
  const [form, setForm] = useState(researchTaskMaterials[0].id);
  const [completionSeconds, setCompletionSeconds] = useState(900);
  const [attempted, setAttempted] = useState(8);
  const [correct, setCorrect] = useState(6);
  const [difficulty, setDifficulty] = useState(3);
  const [ambiguous, setAmbiguous] = useState('');
  const [problems, setProblems] = useState('');
  const [notice, setNotice] = useState('');
  const pilot = researchRepository.read('pilot').sessions;
  const summary = useMemo(() => researchTaskMaterials.map(material => {
    const records = pilot.filter(session => session.form === material.id).flatMap(session => session.pilotReview ? [session.pilotReview] : []);
    const mean = (values: number[]) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
    return { material, records, completion: mean(records.map(record => record.completionSeconds)), accuracy: records.reduce((sum, record) => sum + record.correct, 0) / Math.max(1, records.reduce((sum, record) => sum + record.attempted, 0)), difficulty: mean(records.map(record => record.difficulty)) };
  }), [pilot]);
  const submit = (event: FormEvent) => { event.preventDefault(); const error = researchRepository.addPilotReview(form, { completionSeconds, attempted, correct, difficulty, ambiguousQuestionIds: ambiguous.split(',').map(value => value.trim()).filter(Boolean), technicalProblems: problems }); setNotice(error ?? 'Pilot review added to the isolated pilot environment.'); if (!error) onChange(); };
  return <div className="rc-stack"><section className="rc-panel"><header><div><h2>Isolated pilot review</h2><p>Pilot observations never enter demo, synthetic, or research prototype records. Similar averages do not establish form equivalence.</p></div><FlaskConical size={26}/></header>
    <form className="rc-form rc-pilot-form" onSubmit={submit}><label className="rc-field">Task form<select value={form} onChange={event => setForm(event.target.value as typeof form)}>{researchTaskMaterials.map(material => <option value={material.id} key={material.id}>{material.title}</option>)}</select></label><label className="rc-field">Completion time (seconds)<input type="number" min="1" value={completionSeconds} onChange={event => setCompletionSeconds(Number(event.target.value))}/></label><label className="rc-field">Questions attempted<input type="number" min="0" max="8" value={attempted} onChange={event => setAttempted(Number(event.target.value))}/></label><label className="rc-field">Correct answers<input type="number" min="0" max={attempted} value={correct} onChange={event => setCorrect(Number(event.target.value))}/></label><label className="rc-field">Difficulty (1–5)<input type="number" min="1" max="5" value={difficulty} onChange={event => setDifficulty(Number(event.target.value))}/></label><label className="rc-field">Ambiguous question IDs<input value={ambiguous} onChange={event => setAmbiguous(event.target.value)} placeholder="r1q3, r1q8"/></label><label className="rc-field rc-wide">Technical problems<textarea value={problems} onChange={event => setProblems(event.target.value)} placeholder="Describe observed issues or leave blank."/></label><button className="rc-primary">Record pilot review</button></form><p role="status">{notice}</p>
  </section><section className="rc-panel"><header><h2>Form comparison</h2><p>Descriptive pilot indicators only. Researchers must review content and evidence before approving equivalence.</p></header><div className="rc-table-wrap"><table><thead><tr><th>Form</th><th>Pilot n</th><th>Mean completion</th><th>Attempt accuracy</th><th>Mean difficulty</th><th>Ambiguity flags</th><th>Technical flags</th></tr></thead><tbody>{summary.map(item => <tr key={item.material.id}><th>{item.material.id}</th><td>{item.records.length}</td><td>{item.completion === null ? 'Unavailable' : `${Math.round(item.completion)}s`}</td><td>{item.records.length ? `${Math.round(item.accuracy * 100)}%` : 'Unavailable'}</td><td>{item.difficulty?.toFixed(1) ?? 'Unavailable'}</td><td>{item.records.reduce((sum, record) => sum + record.ambiguousQuestionIds.length, 0)}</td><td>{item.records.filter(record => record.technicalProblems.trim()).length}</td></tr>)}</tbody></table></div></section></div>;
}

const humanLabels: Record<HumanReadinessKey, string> = {
  answerKeysReviewed: 'Answer keys reviewed by a researcher', completeSessionTested: 'Complete 20-minute session tested', pilotTestingCompleted: 'Pilot testing completed', dataExportsVerified: 'Data exports manually verified', consentMaterialsApproved: 'Consent materials approved', universityApprovalConfirmed: 'University or ethics approval confirmed',
};

export function ProtocolReadiness({ onChange }: { onChange: () => void }) {
  const protocol = researchRepository.protocol();
  const readiness = researchRepository.readiness();
  return <div className="rc-stack"><section className="rc-panel"><header><div><h2>Allocation and form strategy</h2><p>Neither decision is inferred from software. A researcher must explicitly approve both before participants can be enrolled.</p></div><ShieldCheck size={27}/></header><div className="rc-approval-grid">
    <label className="rc-check"><input type="checkbox" checked={protocol.allocationApproved} onChange={event => { researchRepository.approveProtocol('allocationApproved', event.target.checked); onChange(); }}/>Approve sequence quotas: ABDC 3 · BCAD 3 · CDBA 2 · DACB 2</label>
    <label className="rc-check"><input type="checkbox" checked={protocol.formStrategyApproved} onChange={event => { researchRepository.approveProtocol('formStrategyApproved', event.target.checked); onChange(); }}/>Approve alternating form strategy: each participant receives both distinct forms per task type, counterbalanced across enrollment order</label>
  </div></section><section className="rc-panel"><header><div><h2>Study-readiness checklist</h2><p>Only structural checks are automatic. Human, institutional, and security approvals remain explicit.</p></div><ClipboardCheck size={27}/></header><div className="rc-readiness">
    {Object.entries(readiness).map(([key, value]) => key in humanLabels ? <label className="rc-check" key={key}><input type="checkbox" checked={value} onChange={event => { researchRepository.setReadiness(key as HumanReadinessKey, event.target.checked); onChange(); }}/>{humanLabels[key as HumanReadinessKey]}</label> : <div className={value ? 'is-ready' : 'is-blocked'} key={key}><span>{value ? 'READY' : 'NOT READY'}</span>{key.replace(/([A-Z])/g, ' $1')}</div>)}
  </div><p className="rc-warning">This frontend prototype is not authorized for real participant data until institutional approval, approved consent, authentication, access control, and secure persistent storage are in place.</p></section></div>;
}
