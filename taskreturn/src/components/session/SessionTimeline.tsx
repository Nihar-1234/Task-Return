export default function SessionTimeline() {
  const phases=[['0–2 min','Task activity','Without reminders'],['2–18 min','Task activity','Assigned reminders'],['18–20 min','Feedback','Session reflection']];
  return <section className="session-timeline"><div className="timeline-title"><span>SESSION TIMELINE</span><strong>20 minutes total</strong></div><div className="timeline-track">{phases.map(([time,title,text],index)=><div className={`timeline-phase phase-${index+1}`} key={time}><i/><span>{time}</span><strong>{title}</strong><small>{text}</small></div>)}</div></section>;
}
