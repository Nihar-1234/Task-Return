import { useMemo, useState } from 'react';
import { ArrowRight, FlaskConical, Info, LockKeyhole, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import ConsentPanel from '../components/session/ConsentPanel';
import GoalSelection from '../components/session/GoalSelection';
import ReminderPreview from '../components/session/ReminderPreview';
import SessionOverview from '../components/session/SessionOverview';
import SessionProgress from '../components/session/SessionProgress';
import SessionTimeline from '../components/session/SessionTimeline';
import SetupNav from '../components/session/SetupNav';
import TaskSelection from '../components/session/TaskSelection';
import ToneSelection from '../components/session/ToneSelection';
import { useSession } from '../context/SessionContext';
import { researchRepository } from '../engine/researchRepository';
import type { ReminderTone, SessionConfiguration, SessionMode, TaskType } from '../types/session';

export default function SessionSetupPage({ mode }: { mode: SessionMode }) {
  const navigate=useNavigate();
  const {beginSession}=useSession();
  const [taskType,setTaskType]=useState<TaskType>('reading');
  const [demoGoal,setDemoGoal]=useState(2);
  const researchGoal = 8;
  const [tone,setTone]=useState<ReminderTone>('encouraging');
  const [participantCode,setParticipantCode]=useState('');
  const [consent,setConsent]=useState(false);
  const assignment = mode === 'research' ? researchRepository.next(participantCode) : undefined;
  const sessionNumber = assignment?.number ?? 1;
  const assignedCondition = assignment?.condition;
  const [attempted,setAttempted]=useState(false);
  const researchValid=participantCode.trim().length>0&&consent&&Boolean(assignment);
  const selectedTask=mode==='demo'?taskType:assignment?.taskType ?? 'reading';
  const selectedGoal=mode==='demo'?demoGoal:researchGoal;
  const title=mode==='demo'?'Experience TaskReturn':'Prepare Your Research Session';
  const description=mode==='demo'?'Explore how adaptive reminders respond to distractions in a short interactive demonstration.':'Review your assigned session, set a personal goal, and confirm the prototype study information before beginning.';
  const particles=useMemo(()=>Array.from({length:18},(_,index)=>({left:`${(index*37)%97}%`,top:`${8+(index*29)%86}%`,delay:`-${(index%8)*.7}s`})),[]);

  function submit() {
    setAttempted(true);
    if(mode==='research'&&(!researchValid || !assignment))return;
    const now=new Date();
    const configuration:SessionConfiguration=mode==='demo'?{
      sessionId:crypto.randomUUID(),mode:'demo',sessionNumber:1,taskType,taskForm:`demo-${taskType}`,reminderMethod:'adaptive',reminderTone:tone,completionGoal:demoGoal,totalQuestions:2,sessionDurationMinutes:3,consentStatus:true,createdAt:now.toISOString(),
    }:{
      sessionId:assignment!.id,mode:'research',participantCode:participantCode.trim().toUpperCase(),sessionNumber,assignedCondition,taskType:assignment!.taskType,taskForm:assignment!.form,reminderMethod:assignment!.method,reminderTone:tone,completionGoal:researchGoal,totalQuestions:8,sessionDurationMinutes:20,consentStatus:consent,createdAt:now.toISOString(),
    };
    beginSession(configuration);navigate('/workspace');
  }

  return <div className={`setup-page setup-${mode}`}><SetupNav mode={mode}/><div className="setup-ambient" aria-hidden="true"><span className="ambient-beam beam-one"/><span className="ambient-beam beam-two"/>{particles.map((particle,index)=><i key={index} style={particle}/>)}</div><main className="setup-main page-width"><SessionProgress/><motion.div className="setup-layout" initial={{opacity:0,y:18}} animate={{opacity:1,y:0}} transition={{duration:.7,ease:[.2,.7,.2,1]}}><SessionOverview mode={mode} taskType={selectedTask} tone={tone} goal={selectedGoal} sessionNumber={sessionNumber}/><section className="configuration-panel" aria-labelledby="setup-heading"><div className="config-topline"><span className={`session-badge ${mode}`}>{mode==='demo'?<Sparkles size={13}/>:<FlaskConical size={13}/>} {mode==='demo'?'CUSTOM DEMO':'RESEARCH SESSION'}</span><span className="secure-session"><LockKeyhole size={12}/>IN-MEMORY SESSION</span></div><h2 id="setup-heading">{title}</h2><p className="config-intro">{description}</p>
      {mode==='demo'?<><TaskSelection value={taskType} onChange={setTaskType}/><div className="config-split"><GoalSelection value={demoGoal} max={2} onChange={setDemoGoal}/><ToneSelection value={tone} onChange={setTone}/></div><ReminderPreview tone={tone}/><div className="demo-notice"><Info size={17}/><p><strong>Demonstration privacy</strong>This demo detects when you leave and return to the task tab. Activity is temporary and is not collected as research data.</p></div><div className="session-facts"><span><small>Duration</small>Approximately 2–3 min</span><span><small>Reminder method</small>Adaptive</span><span><small>Data storage</small>Temporary session</span></div></>:<><div className="participant-field"><label htmlFor="participant-code">Assigned participant code</label><div className={`input-shell ${attempted&&!participantCode.trim()?'has-error':''}`}><span>TR–</span><input id="participant-code" value={participantCode} onChange={event=>setParticipantCode(event.target.value.replace(/[^a-zA-Z0-9-]/g,'').slice(0,12))} placeholder="ST001" autoComplete="off" aria-describedby="participant-help participant-error"/></div><small id="participant-help">Use only the code supplied by the researcher. Do not enter your name or email.</small>{attempted&&!participantCode.trim()&&<span className="validation-message" id="participant-error">Enter the assigned participant code to continue.</span>}</div><div className="assignment-panel" aria-live="polite"><div><span>PROTOTYPE ASSIGNMENT</span><strong>{assignment ? `Session ${assignment.number} is ready` : 'No eligible session for this code'}</strong><small>{assignment ? 'The task and reminder settings are assigned by the researcher.' : 'Check your assigned code with the researcher. Breaks and the second study day may affect availability.'}</small></div></div><SessionTimeline/><ConsentPanel checked={consent} onChange={setConsent}/>{attempted&&!consent&&<span className="validation-message consent-validation">Confirm the prototype study information before beginning.</span>}</>}
      <button type="button" className="begin-session" disabled={mode==='research'&&!researchValid} onClick={submit}><span>{mode==='demo'?'Agree and Begin Demo':'Begin Research Session'}</span><ArrowRight size={19}/><i/></button>{mode==='research'&&<p className="research-prototype-footer">Frontend prototype only. Use fictitious participant codes only. Approved consent, access controls, and secure storage are required before collecting research data.</p>}
    </section></motion.div></main></div>;
}
