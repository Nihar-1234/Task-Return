export default function GoalSelection({ value, max, onChange }: { value: number; max: number; onChange: (value: number) => void }) {
  const goals = Array.from({length:max},(_,index)=>index+1);
  return <fieldset className="setup-fieldset goal-fieldset"><legend>Completion goal <span>Choose a personal target</span></legend><div className={`goal-options ${max > 2 ? 'is-expanded' : ''}`}>{goals.map(goal => <button type="button" key={goal} className={value === goal ? 'is-selected' : ''} aria-pressed={value === goal} onClick={() => onChange(goal)}><strong>{goal}</strong><span>{goal === 1 ? 'question' : 'questions'}</span></button>)}</div>{max === 8 && <p className="field-note">The research task contains eight questions regardless of your personal goal.</p>}</fieldset>;
}
