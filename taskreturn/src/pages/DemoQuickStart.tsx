import { Clock3, Eye, Play } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ProductHeader from '../components/ProductHeader';
import { useSession } from '../context/SessionContext';
import { createQuickDemoSession, DEMO_PATHS } from '../engine/demoMode';
import '../styles/demo.css';
import '../styles/demoProduct.css';

export default function DemoQuickStart() {
  const { beginSession } = useSession();
  const navigate = useNavigate();
  const start = () => { beginSession(createQuickDemoSession()); navigate('/workspace'); };

  return <main className="tr-demo tr-quick">
    <ProductHeader context="Demo Mode" back={{ to: DEMO_PATHS.home, label: 'Demo options' }}/>
    <div className="tr-quick-layout tr-content">
      <section>
        <p className="tr-eyebrow">Quick Start</p>
        <h1>Ready to begin?</h1>
        <p className="tr-lead">Try a short reading task with adaptive reminders. You can end the session at any time.</p>
        <div className="tr-consent">
          <Eye size={22}/><div><h2>Temporary tab visibility monitoring</h2>
            <p>Once you start, TaskReturn records when this tab becomes hidden and visible. The demo is anonymous. Activity stays in this temporary demo and clears when you reset it.</p>
          </div>
        </div>
        <button className="tr-button tr-primary" type="button" onClick={start}><Play size={16} fill="currentColor"/> Agree and start demo</button>
      </section>
      <aside className="tr-session-ticket">
        <Clock3 size={22}/><strong>03:00</strong><p>Maximum session time</p>
        <dl><div><dt>Task</dt><dd>Reading</dd></div><div><dt>Questions</dt><dd>2</dd></div><div><dt>Reminders</dt><dd>Adaptive</dd></div><div><dt>Tone</dt><dd>Encouraging</dd></div></dl>
      </aside>
    </div>
  </main>;
}
