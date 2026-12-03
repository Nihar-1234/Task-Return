import { lazy, Suspense, useMemo, useState, type FormEvent } from 'react';
import { Activity, ArrowDownToLine, ArrowLeft, ArrowUpRight, Blocks, ChartNoAxesCombined, CircleDot, ClipboardCheck, Clock3, Database, FlaskConical, Layers3, MessageSquare, Orbit, PanelLeftClose, PanelLeftOpen, ScanLine, Settings2, Users, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { researchRepository, ALLOCATION, TARGET, type Environment, type StudySession } from '../engine/researchRepository';
import { dictionary, exportTypes, makeExport, mean, median, paired, ratings, recoveries, reminders, summarize } from '../engine/researchAnalysis';
import { CONDITION_MAP, COUNTERBALANCE_ORDERS, type CounterbalanceOrder } from '../types/session';
import { formatDuration as duration } from '../utils/resultsMetrics';
import { PilotLab, ProtocolReadiness, TaskMaterialLab } from '../components/research/ResearchProtocolLab';
import Logo from '../components/Logo';
import '../styles/researcher.css';

const Constellation = lazy(() => import('../components/ResearchConstellation'));
const Replay = lazy(() => import('../components/RecoveryJourney'));
const navigation = [
  ['Overview', Orbit], ['Participants', Users], ['Comparative Analytics', ChartNoAxesCombined],
  ['Intervention Analysis', Activity], ['Feedback Analysis', MessageSquare], ['Session Explorer', ScanLine],
  ['Task Material Lab', FlaskConical], ['Pilot Review', ClipboardCheck], ['Data Exports', Database], ['Study Configuration', Settings2],
] as const;
type View = (typeof navigation)[number][0];
const environments: Record<Environment, string> = { synthetic: 'Synthetic showcase', demo: 'Anonymous demo', pilot: 'Isolated pilot', research: 'Research prototype' };
const interventionTypes = [
  ['nudge', 'The Nudge', Orbit], ['time-mirror', 'Time Mirror', Clock3],
  ['self-ghost', 'Self-Ghost', Activity], ['micro-mission', 'Micro Mission', CircleDot],
] as const;
const showTime = (value: number | null | undefined) => value == null ? 'Unavailable' : duration(value);
const percent = (value: number | null) => value === null ? 'Unavailable' : `${Math.round(value * 100)}%`;
const date = (value?: number) => value === undefined ? '—' : new Date(value).toLocaleString();
const studyConditions = Object.entries(CONDITION_MAP);

function Status({ value }: { value: StudySession['status'] }) {
  return <span className={`rc-status ${value}`}><i />{value}</span>;
}

function SessionSchedule({ session, code, onChange }: { session: StudySession; code: string; onChange: () => void }) {
  const localValue = (timestamp?: number) => timestamp ? new Date(timestamp - new Date(timestamp).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '';
  const [value, setValue] = useState(localValue(session.scheduledStartAt));
  const [notice, setNotice] = useState('');
  if (session.status !== 'pending') return null;
  return <details className="rc-schedule"><summary>{session.scheduledStartAt ? `Scheduled ${date(session.scheduledStartAt)}` : 'Schedule session'}</summary><label>Start time<input type="datetime-local" value={value} onChange={event => setValue(event.target.value)}/></label><button type="button" onClick={() => { const error = researchRepository.schedule(code, session.number, new Date(value).getTime()); setNotice(error ?? 'Schedule saved.'); if (!error) onChange(); }}>Save schedule</button><small role="status">{notice}</small></details>;
}

function Choice({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[] }) {
  return <label className="rc-field">{label}<select value={value} onChange={e => onChange(e.target.value)}>
    <option value="">All</option>{options.map(option => <option key={option}>{option}</option>)}
  </select></label>;
}

function DotPlot({ groups }: { groups: Array<{ name: string; values: number[]; color: string }> }) {
  const max = Math.max(10, Math.ceil(Math.max(0, ...groups.flatMap(group => group.values)) / 10) * 10);
  return <figure className="rc-dotplot" aria-label="Individual recovery measurements in seconds">
    {groups.map(group => <div className="rc-dotrow" key={group.name}>
      <span>{group.name} <small>n={group.values.length}</small></span>
      <div className="rc-dottrack">{group.values.map((value, i) =>
        <i key={i} title={duration(value)} style={{ left: `${value / max * 100}%`, top: `${20 + ((i * 29) % 54)}%`, background: group.color }} />)}</div>
    </div>)}
    <div className="rc-axis"><span>0s</span><span>{max / 2}s</span><span>{max}s</span></div>
    <details><summary>Individual observations</summary>{groups.map(group => <p key={group.name}>{group.name}: {group.values.map(value => duration(value)).join(', ') || 'Unavailable'}</p>)}</details>
  </figure>;
}

function Analytics({ sessions }: { sessions: StudySession[] }) {
  const groups = ['fixed', 'adaptive'].map(method => ({ method, stats: summarize(sessions.filter(item => item.method === method)) }));
  return <div className="rc-stack">
    <section className="rc-panel"><header><h2>Recovery by reminder method</h2><p>Descriptive observations. Multiple measurements can come from the same participant.</p></header>
      <DotPlot groups={groups.map(({ method, stats }, i) => ({ name: method, values: stats.measurements, color: i ? '#a68cff' : '#49e5ff' }))}/>
      <div className="rc-table-wrap"><table><thead><tr>{['Method','Participants','Sessions','Interruptions','Valid recoveries','Incomplete','Mean','Median','Qualifying time away','Completion','Answer accuracy','Overall correct'].map(label => <th key={label}>{label}</th>)}</tr></thead>
        <tbody>{groups.map(({ method, stats }) => <tr key={method}><th>{method}</th><td>{stats.participants || '—'}</td><td>{stats.recorded}</td><td>{stats.interruptions}</td>
          <td>{stats.measurements.length}</td><td>{stats.incomplete}</td><td>{showTime(stats.mean)}</td><td>{showTime(stats.median)}</td><td>{stats.recorded ? duration(stats.awaySeconds) : 'Unavailable'}</td>
          <td>{percent(stats.completionRate)}</td><td>{percent(stats.accuracy)}</td><td>{stats.questions ? `${stats.correct} / ${stats.questions}` : '—'}</td></tr>)}</tbody></table></div>
    </section>
    <section className="rc-panel"><header><h2>Within-participant comparisons</h2><p>For each task, average observed recovery times within each participant and method using completed sessions. Difference is adaptive minus fixed. Missing pairs are excluded.</p></header>
      <div className="rc-split">{(['reading','problem-solving'] as const).map(task => {
        const { pairs, excluded } = paired(sessions, task);
        return <article key={task}><h3>{task === 'reading' ? 'Reading' : 'Problem-solving'}</h3><p>{pairs.length} matched pairs · {excluded} excluded</p>
          {pairs.length > 0 && <table><thead><tr><th>Code</th><th>Fixed</th><th>Adaptive</th><th>Difference</th></tr></thead><tbody>
            {pairs.map(pair => <tr key={pair.code}><th>{pair.code}</th><td>{duration(pair.fixed)}</td><td>{duration(pair.adaptive)}</td><td>{pair.difference.toFixed(1)}s</td></tr>)}</tbody></table>}</article>;
      })}</div>
    </section>
  </div>;
}

function FeedbackAnalysis({ sessions }: { sessions: StudySession[] }) {
  return <section className="rc-panel"><header><h2>Participant feedback</h2><p>The averages use available ratings on a five-point scale. Missing and inapplicable responses are counted separately.</p></header>
      <div className="rc-split">{(['helpfulness','annoyance'] as const).map(field => {
        const summary = ratings(sessions, field);
        return <article key={field}><h3 className="rc-capitalize">{field}</h3><p>{summary.valid} valid · {summary.unavailable} not applicable · {summary.missing} missing · {summary.mean?.toFixed(2) ?? 'Unavailable'} mean</p>
          {summary.counts.map((count, i) => <div className="rc-rating" key={i}><span>{i + 1}</span><meter min="0" max={Math.max(1, ...summary.counts)} value={count}/><span>{count}</span></div>)}</article>;
      })}</div>
      <details><summary>Coded optional comments</summary>{sessions.filter(item => item.feedback && (item.feedback.leavingReason || item.feedback.reminderComments || item.feedback.suggestions)).map(item =>
        <p key={item.id}><strong>{item.code ?? 'Anonymous'} · {item.id}</strong> {item.feedback!.leavingReason} {item.feedback!.reminderComments} {item.feedback!.suggestions}</p>)}</details>
  </section>;
}

export default function ResearcherDashboard() {
  const [view, setView] = useState<View>('Overview');
  const [environment, setEnvironment] = useState<Environment>('synthetic');
  const [collapsed, setCollapsed] = useState(false);
  const [revision, setRevision] = useState(0);
  const [filter, setFilter] = useState({ condition: '', method: '', task: '', participant: '', number: '', form: '', status: '', query: '' });
  const [focused, setFocused] = useState<string>();
  const [selection, setSelection] = useState<string>();
  const [sort, setSort] = useState('Newest first');
  const [code, setCode] = useState('');
  const [sequence, setSequence] = useState<CounterbalanceOrder>('ABDC');
  const [approved, setApproved] = useState(false);
  const [notice, setNotice] = useState('');
  const data = useMemo(() => researchRepository.read(environment), [environment, revision]);
  const totals = useMemo(() => summarize(data.sessions), [data]);
  const fixed = summarize(data.sessions.filter(item => item.method === 'fixed'));
  const adaptive = summarize(data.sessions.filter(item => item.method === 'adaptive'));
  const binWidth = Math.max(5, Math.ceil(Math.max(0, ...totals.measurements) / 50) * 5);
  const expected = data.participants.length * 4;
  const current = data.sessions.find(item => item.id === selection);
  const participant = data.participants.find(item => item.code === focused);
  const filtered = data.sessions.filter(item => (!filter.condition || item.condition === filter.condition) &&
    (!filter.method || item.method === filter.method) && (!filter.task || item.taskType === filter.task) &&
    (!filter.participant || item.code === filter.participant) && (!filter.number || String(item.number) === filter.number) &&
    (!filter.form || item.form === filter.form) && (!filter.status || item.status === filter.status) &&
    (!filter.query || `${item.code ?? ''} ${item.id}`.toLowerCase().includes(filter.query.trim().toLowerCase())));
  const update = (key: keyof typeof filter) => (value: string) => setFilter(previous => ({ ...previous, [key]: value }));
  const clearFilters = () => setFilter({ condition: '', method: '', task: '', participant: '', number: '', form: '', status: '', query: '' });
  const open = (session: StudySession) => { setSelection(session.id); setView('Session Explorer'); };
  const openParticipant = (value: string) => { setFocused(value); setView('Participants'); };
  const navigate = (next: View) => { setView(next); setSelection(undefined); clearFilters(); window.scrollTo(0, 0); };
  const enroll = (event: FormEvent) => {
    event.preventDefault();
    const error = researchRepository.enroll(code, sequence, approved);
    setNotice(error ?? `${code.trim().toUpperCase()} was assigned sequence ${sequence}.`);
    if (!error) { setCode(''); setRevision(value => value + 1); }
  };
  const download = (type: (typeof exportTypes)[number], format: 'csv' | 'json') => {
    const content = makeExport(environment, data.sessions, type, Object.fromEntries(data.participants.map(item => [item.code, item.sequence ?? ''])));
    const url = URL.createObjectURL(new Blob([content[format]], { type: format === 'csv' ? 'text/csv;charset=utf-8' : 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `taskreturn-${environment}-${type}.${format}`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const isAnalysis = view === 'Comparative Analytics' || view === 'Intervention Analysis' || view === 'Feedback Analysis';
  const metrics = [
    { label: 'Enrolled participants', value: environment === 'demo' ? '—' : data.participants.length, note: environment === 'demo' ? 'Anonymous sessions' : `${TARGET} planned volunteers`, icon: Users },
    { label: 'Study completion', value: expected ? percent(totals.completed / expected) : '—', note: `${totals.completed} completed · ${expected || '—'} assigned`, icon: Layers3 },
    { label: 'Qualifying interruptions', value: totals.interruptions, note: 'Individual absences ≥ 5 seconds', icon: Activity },
    { label: 'Measured recoveries', value: totals.measurements.length, note: `${totals.incomplete} incomplete after a reminder`, icon: Clock3 },
  ];
  return <main className={`rc ${collapsed ? 'rc-collapsed' : ''}`}>
    <aside className="rc-rail">
      <Link className="rc-brand rc-brand-product" to="/" aria-label="TaskReturn home"><Logo compact/></Link>
      <button type="button" className="rc-collapse" aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'} onClick={() => setCollapsed(value => !value)}>{collapsed ? <PanelLeftOpen size={17}/> : <PanelLeftClose size={17}/>}</button>
      <nav aria-label="Researcher sections">{navigation.map(([label, Icon]) => <button key={label} type="button" title={label} aria-label={label} aria-current={view === label ? 'page' : undefined} onClick={() => navigate(label)}><Icon size={18}/><span>{label}</span></button>)}</nav>
      <div className="rc-rail-footer"><Link to="/research/setup"><FlaskConical size={16}/><span>Participant setup</span><ArrowUpRight size={13}/></Link><p><i />In-memory prototype</p></div>
    </aside>
    <div className="rc-main">
      <header className="rc-toolbar"><span>TaskReturn research workspace</span><label>Data environment<select value={environment} onChange={e => { setEnvironment(e.target.value as Environment); setFocused(undefined); setSelection(undefined); clearFilters(); setNotice(''); }} aria-label="Data environment">
        {Object.entries(environments).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label></header>
      <div className={`rc-banner ${environment}`}><span>{environment === 'synthetic' ? 'Synthetic showcase data. Not research findings.' : environment === 'demo' ? 'Anonymous demo sessions' : environment === 'pilot' ? 'Isolated pilot material review' : 'Research prototype records. Fictitious codes only.'}</span><small>Records are held in memory</small></div>
      <div className="rc-body">
        <header className="rc-heading"><div><p className="tr-eyebrow">{view === 'Overview' ? 'Study overview' : 'Research Dashboard'}</p><h1>{view === 'Overview' ? 'Research Dashboard' : view}</h1></div>{view === 'Overview' && <button type="button" className="rc-primary" onClick={() => navigate('Session Explorer')}>Explore sessions</button>}</header>
        {view === 'Overview' && <>
          <div className="rc-kpis">{metrics.map(({ label, value, note, icon: Icon }) => <article key={label}><div><span>{label}</span><Icon size={17}/></div><strong>{value}</strong><small>{note}</small></article>)}</div>
          <div className="rc-overview">
            <section className="rc-panel rc-constellation">
              <header><div><h2>Research Constellation</h2><p>Schematic of participants and assigned sessions</p></div><Orbit size={26}/></header>
              <div className="rc-cosmos">{data.participants.length ? <Suspense fallback={<p className="rc-empty">Loading constellation…</p>}>
                <Constellation participants={data.participants} onParticipant={openParticipant} onSession={open}/>
              </Suspense> : <p className="rc-empty">{environment === 'demo' ? 'Anonymous demos have no coded participant assignments.' : 'Create a coded prototype participant to map their sessions.'}</p>}
                <div className="rc-cosmos-caption"><span>● Participant</span><span>◆ Completed</span><span>◇ Pending or incomplete</span></div>
              </div>
              <div className="rc-node-controls">{data.participants.map(item => <button key={item.code} type="button" onClick={() => openParticipant(item.code)}>{item.code}</button>)}</div>
            </section>
            <section className="rc-panel rc-recovery">
              <header><h2>Recovery profile</h2><p>Observed time from visible return to first valid task action</p></header>
              {[{ name: 'Fixed', stats: fixed }, { name: 'Adaptive', stats: adaptive }].map(({ name, stats }, i) => <article className={`rc-recovery-item recovery-${i}`} key={name}>
                <span>{name} reminders</span><strong>{showTime(stats.mean)}</strong><p>{showTime(stats.median)} median · {stats.measurements.length} observations</p>
                {stats.measurements.length > 0 && <div className="rc-mini-distribution" aria-hidden="true">
                  {Array.from({ length: 10 }, (_, bin) => {
                    const count = stats.measurements.filter(value => value >= bin * binWidth &&
                      (bin === 9 || value < (bin + 1) * binWidth)).length;
                    return <i key={bin} title={`${bin * binWidth}–${(bin + 1) * binWidth}s: ${count}`}
                      style={{ height: `${count ? Math.max(7, count / stats.measurements.length * 100) : 0}%` }}/>;
                  })}
                </div>}
              </article>)}
              <div className="rc-feedback-total"><span>Available feedback</span><strong>{totals.responses}</strong></div>
              <button type="button" onClick={() => navigate('Comparative Analytics')}>View comparative analytics <ArrowUpRight size={15}/></button>
            </section>
          </div>
          <section className="rc-panel rc-condition-key"><header><h2>Experimental conditions</h2></header><div>{studyConditions.map(([letter, item]) => <span key={letter}><b>{letter}</b>{item.taskType} · {item.reminderMethod}</span>)}</div></section>
        </>}
        {view === 'Participants' && <div className="rc-stack">
          {environment === 'research' && <section className="rc-panel"><header><h2>Create coded prototype participant</h2><p>Proposed quotas are 3, 3, 2, 2. Allocation and alternating form strategy must first be approved in Study Configuration.</p></header>
            <form className="rc-form" onSubmit={enroll}><label className="rc-field">Participant code<input value={code} onChange={e => setCode(e.target.value)} placeholder="ST001" maxLength={5} required/></label>
              <label className="rc-field">Sequence<select value={sequence} onChange={e => setSequence(e.target.value as CounterbalanceOrder)}>{COUNTERBALANCE_ORDERS.map((order, index) => <option key={order} value={order}>{order} · {data.participants.filter(item => item.sequence === order).length}/{ALLOCATION[index]}</option>)}</select></label>
              <label className="rc-check"><input type="checkbox" checked={approved} onChange={e => setApproved(e.target.checked)} required/>I confirm this enrollment uses the approved allocation and form strategy.</label>
              <button className="rc-primary">Create participant</button></form><p role="status">{notice}</p></section>}
          <section className="rc-panel"><header><h2>{participant ? `${participant.code} · ${participant.sequence}` : 'Experimental session matrix'}</h2><p>Two sessions per day. Five minutes between sessions, after the feedback period.</p></header>
            {participant && <button type="button" className="rc-back" onClick={() => setFocused(undefined)}><ArrowLeft size={15}/> All participants</button>}
            {participant && environment === 'research' && participant.sessions.some(item => item.status === 'pending') && <details className="rc-withdraw">
              <summary>Withdraw pending sessions</summary>
              <p>Confirm that the remaining pending assignments for {participant.code} should be marked withdrawn. Recorded sessions are retained.</p>
              <button type="button" onClick={() => {
                if (researchRepository.withdrawPending(participant.code)) setRevision(value => value + 1);
              }}>Confirm withdrawal</button>
            </details>}
            {!data.participants.length ? <p className="rc-empty">No coded participants in this environment.</p> : <div className="rc-table-wrap"><table><thead><tr><th>Participant</th><th>Sequence</th><th>Day 1 · Session 1</th><th>Day 1 · Session 2</th><th>Day 2 · Session 3</th><th>Day 2 · Session 4</th></tr></thead>
              <tbody>{(participant ? [participant] : data.participants).map(item => <tr key={item.code}><th><button type="button" onClick={() => setFocused(item.code)}>{item.code}</button></th><td>{item.sequence}</td>
                {item.sessions.map(session => <td key={session.id}><button type="button" onClick={() => open(session)}><b>{session.condition}</b> · {session.form}</button><br/><Status value={session.status}/><small className="rc-date">{date(session.result?.endedAt)}</small>{environment === 'research' && <SessionSchedule session={session} code={item.code} onChange={() => setRevision(value => value + 1)}/>}</td>)}</tr>)}</tbody></table></div>}
          </section>
        </div>}
        {(isAnalysis || (view === 'Session Explorer' && !current)) && <section className="rc-panel rc-filters" aria-label="Data filters">
          <Choice label="Condition" value={filter.condition} onChange={update('condition')} options={['A','B','C','D']}/>
          <Choice label="Method" value={filter.method} onChange={update('method')} options={['fixed','adaptive']}/>
          <Choice label="Task type" value={filter.task} onChange={update('task')} options={['reading','problem-solving']}/>
          <Choice label="Participant" value={filter.participant} onChange={update('participant')} options={data.participants.map(item => item.code)}/>
          <Choice label="Session" value={filter.number} onChange={update('number')} options={['1','2','3','4']}/>
          <Choice label="Task form" value={filter.form} onChange={update('form')} options={[...new Set(data.sessions.map(item => item.form))]}/>
          {view === 'Session Explorer' && <Choice label="Status" value={filter.status} onChange={update('status')} options={['pending','completed','incomplete','withdrawn']}/>}
          <button type="button" onClick={clearFilters}><X size={15}/> Clear filters</button>
        </section>}
        {view === 'Comparative Analytics' && <Analytics sessions={filtered}/>}
        {view === 'Feedback Analysis' && <FeedbackAnalysis sessions={filtered}/>}
        {view === 'Intervention Analysis' && <section className="rc-panel"><header><h2>Observed intervention outcomes</h2><p>Interventions are selected in different circumstances. Observed recovery times cannot establish which intervention is more effective.</p></header>
          <div className="rc-interventions">{interventionTypes.map(([type, label, Icon]) => {
            const records = filtered.flatMap(reminders).filter(item => item.type === type);
            const values = records.flatMap(item => item.recoverySeconds === undefined ? [] : [item.recoverySeconds]);
            return <article key={type}><Icon size={27}/><h3>{label}</h3><strong>{records.length} delivered</strong><p>{values.length} observed · {records.length - values.length} incomplete</p><p>{showTime(mean(values))} mean · {showTime(median(values))} median</p><details><summary>Individual observations</summary><p>{values.map(value => duration(value)).join(', ') || 'Unavailable'}</p></details></article>;
          })}</div></section>}
        {view === 'Session Explorer' && (current ? <div className="rc-stack">
          <section className="rc-panel"><button className="rc-back" type="button" onClick={() => setSelection(undefined)}><ArrowLeft size={15}/> All sessions</button>
            <header><h2>{current.id}</h2><p>{current.code ?? 'Anonymous demo'} · Session {current.number} · {current.condition ?? current.method} · {current.form}</p></header>
            <Status value={current.status}/>
            {current.result && <><p>{date(current.result.endedAt)} · {duration(current.result.durationSeconds)} task duration · {summarize([current]).interruptions} qualifying interruptions · {duration(summarize([current]).awaySeconds)} qualifying time away</p>
              <p>Completion: {current.result.submittedQuestions}/{current.result.totalQuestions} ({Math.round(current.result.submittedQuestions / current.result.totalQuestions * 100)}%) · Answer accuracy: {current.result.submittedQuestions ? `${current.result.correctAnswers}/${current.result.submittedQuestions} (${Math.round(current.result.correctAnswers / current.result.submittedQuestions * 100)}%)` : 'Unavailable'} · Overall correct: {current.result.correctAnswers}/{current.result.totalQuestions} ({Math.round(current.result.correctAnswers / current.result.totalQuestions * 100)}%)</p>
              <p>Recoveries from visible return to first valid task action: {recoveries(current).map(value => duration(value)).join(', ') || 'Unavailable'}</p>
              <p>Helpfulness: {current.feedback?.helpfulness ?? 'Unavailable'} · Annoyance: {current.feedback?.annoyance ?? 'Unavailable'}</p>
              <p>{[current.feedback?.leavingReason, current.feedback?.reminderComments, current.feedback?.suggestions].filter(Boolean).join(' · ')}</p>
              <details><summary>Intervention history</summary>{reminders(current).map(item => <p key={item.interventionId}>{date(item.deliveredAt)} · {item.type} · {showTime(item.recoverySeconds)} · {item.decisionReason}</p>)}</details></>}
          </section>
          {current.result && <Suspense fallback={<p>Loading Recovery Journey…</p>}><Replay key={current.id} result={current.result}/></Suspense>}
        </div> : <section className="rc-panel"><header><h2>Session records</h2><p>{filtered.length} records in the current selection</p></header>
          <div className="rc-form"><label className="rc-field">Search by code or session ID<input value={filter.query} onChange={e => update('query')(e.target.value)}/></label>
            <label className="rc-field">Sort by task end<select value={sort} onChange={e => setSort(e.target.value)}><option>Newest first</option><option>Oldest first</option></select></label></div>
          {!filtered.length ? <p className="rc-empty">No sessions match these filters.</p> : <div className="rc-table-wrap"><table><thead><tr><th>Session ID</th><th>Participant</th><th>Condition</th><th>Task form</th><th>Status</th><th>Task ended</th></tr></thead><tbody>
            {[...filtered].sort((a, b) => ((b.result?.endedAt ?? 0) - (a.result?.endedAt ?? 0)) * (sort === 'Newest first' ? 1 : -1)).map(item =>
              <tr key={item.id}><th><button type="button" onClick={() => open(item)}>{item.id} <ArrowUpRight size={12}/></button></th><td>{item.code ?? 'Anonymous'}</td><td>{item.condition ?? item.method}</td><td>{item.form}</td><td><Status value={item.status}/></td><td>{date(item.result?.endedAt)}</td></tr>)}
          </tbody></table></div>}</section>)}
        {view === 'Task Material Lab' && <TaskMaterialLab onChange={() => setRevision(value => value + 1)}/>} 
        {view === 'Pilot Review' && <PilotLab onChange={() => setRevision(value => value + 1)}/>} 
        {view === 'Data Exports' && <div className="rc-stack"><section className="rc-panel"><header><h2>Data Center</h2><p>Exports use the selected environment. Missing values are blank in CSV and null in JSON.</p></header>
          {exportTypes.map(type => <div className="rc-export" key={type}><strong>{({ assignments: 'Participant assignments', sessions: 'Session summaries', activity: 'Browser activity events', interruptions: 'Qualifying interruptions', recoveries: 'Recovery measurements', interventions: 'Intervention records', submissions: 'Task submissions', feedback: 'Participant feedback' })[type]}</strong><button type="button" onClick={() => download(type, 'csv')}><ArrowDownToLine size={15}/> CSV</button><button type="button" onClick={() => download(type, 'json')}><ArrowDownToLine size={15}/> JSON</button></div>)}
        </section><section className="rc-panel"><header><h2>Data dictionary</h2></header><div className="rc-table-wrap"><table><thead><tr><th>Field</th><th>Definition</th></tr></thead><tbody>{Object.entries(dictionary).map(([field, definition]) => <tr key={field}><th>{field}</th><td>{definition}</td></tr>)}</tbody></table></div></section></div>}
        {view === 'Study Configuration' && <div className="rc-stack">
          <ProtocolReadiness onChange={() => setRevision(value => value + 1)}/>
          <section className="rc-panel"><header><h2>Study protocol</h2><p>Read-only prototype configuration.</p></header>
            <div className="rc-split"><article><h3>Session structure</h3><p>Ten college volunteers aged 18 or older. Four sessions across two days with a five-minute break between the two sessions on each day.</p><p>20 minutes per session. Two minutes without reminders, 16 minutes with assigned reminders, then two minutes of feedback.</p></article>
              <article><h3>Reminder protocol</h3><p>Qualifying threshold: five seconds. Wording tones: neutral and encouraging. Fixed reminders always use The Nudge.</p><p>Adaptive priority: Micro Mission after visible inactivity and another departure, Self-Ghost on the third or later qualifying interruption with earlier comparable progress, Time Mirror after 30 seconds away or two qualifying interruptions, otherwise The Nudge.</p></article></div>
            <p>Proposed sequence quotas: ABDC 3 · BCAD 3 · CDBA 2 · DACB 2. This is near-balanced and requires researcher approval.</p>
            <table><thead><tr><th>Condition</th><th>Task</th><th>Reminders</th><th>Proposed form</th></tr></thead><tbody>{studyConditions.map(([letter, item]) => <tr key={letter}><th>{letter}</th><td>{item.taskType}</td><td>{item.reminderMethod}</td><td>{item.taskForm}</td></tr>)}</tbody></table>
            <p>Each participant receives both distinct forms for each task type through the approved alternating assignment strategy. Pilot similarity is descriptive and never automatically treated as evidence of equivalence.</p>
          </section><section className="rc-panel"><header><h2>Research safeguards</h2></header><p>Use fictitious codes and comments. Collecting real participant data requires university approval, approved consent materials, secure storage, authentication and access controls. Browser visibility measures whether the task page is visible; it does not establish attention.</p></section>
        </div>}
      </div>
      <footer className="rc-footer"><Blocks size={14}/> TaskReturn Research Prototype <span>Session records are held in memory.</span></footer>
    </div>
  </main>;
}
