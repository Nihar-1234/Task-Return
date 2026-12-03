import { Eye, Play, ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useSession } from '../context/SessionContext';
import { createQuickDemoSession, DEMO_PATHS } from '../engine/demoMode';
import '../styles/demo.css';

export default function DemoQuickStart() {
  const { beginSession } = useSession();
  const navigate = useNavigate();
  const start = () => { beginSession(createQuickDemoSession()); navigate('/workspace'); };
  return <main className="symposium-consent"><section>
    <span className="symposium-kicker"><ShieldCheck size={16}/> ANONYMOUS QUICK START</span><h1>Ready to experience a focused return?</h1><p>This demonstration uses the existing two-question reading task with adaptive, encouraging reminders. It lasts no more than three minutes and can be ended at any time.</p>
    <div className="visibility-notice"><Eye/><div><strong>Temporary browser visibility monitoring</strong><p>After you start, TaskReturn detects when this browser tab becomes hidden and visible again. It does not determine whether you are paying attention. Activity is held only for this temporary demonstration and is cleared by Demo Reset.</p></div></div>
    <ul><li>No personal information is requested.</li><li>No monitoring begins until you select “Agree and start demo.”</li><li>No activity is added to research participant records.</li></ul>
    <div className="symposium-consent-actions"><button type="button" onClick={start}><Play/>Agree and start demo</button><Link to={DEMO_PATHS.home}>Return to Demo Mode</Link></div>
  </section></main>;
}
