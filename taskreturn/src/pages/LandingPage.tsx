import { ArrowUpRight, BookOpen, Clock3, Layers3, MousePointerClick } from 'lucide-react';
import { Link } from 'react-router-dom';
import Hero from '../components/Hero';
import { DEMO_PATHS } from '../engine/demoMode';
import '../styles/product.css';

const steps = [
  { icon: BookOpen, title: 'Work on a task', text: 'Read a short passage or solve a logic problem.' },
  { icon: Layers3, title: 'Leave and return', text: 'The workspace records when its tab becomes hidden and visible.' },
  { icon: MousePointerClick, title: 'Resume your work', text: 'A reminder can offer a next step. Your first task action marks the return.' },
  { icon: Clock3, title: 'Review the session', text: 'The Recovery Journey shows the sequence and timing of recorded events.' },
];
const strategies = [
  ['The Nudge', 'A brief invitation to resume.', 'nudge'],
  ['Time Mirror', 'A neutral summary of time away.', 'time-mirror'],
  ['Self-Ghost', 'A comparison to eligible earlier progress.', 'self-ghost'],
  ['Micro Mission', 'One manageable next action.', 'micro-mission'],
];

export default function LandingPage() {
  return <main className="product-home">
    <Hero/>
    <section className="product-process product-width" id="how-it-works" aria-label="How TaskReturn works">
      {steps.map(({ icon: Icon, title, text }) => <article key={title}>
        <Icon size={20} strokeWidth={1.5}/><h2>{title}</h2><p>{text}</p>
      </article>)}
    </section>
    <section className="product-editorial product-width" id="about">
      <div><p className="product-label">The research question</p><h2>What happens between a return and a restart?</h2></div>
      <div><p>Returning to a tab and getting back to work are two different events. TaskReturn compares fixed and adaptive reminders to study what happens in the interval between them.</p>
        <div className="product-measure" aria-label="Recovery time runs from visible return to the first valid task action">
          <span>Visible return</span><i aria-hidden="true"/><span>First task action</span>
        </div>
        <p className="product-small">Tab visibility records whether the task page is visible. It cannot establish attention.</p>
      </div>
    </section>
    <section className="product-strategies product-width" aria-labelledby="strategies-heading">
      <header><div><p className="product-label">Adaptive reminders</p><h2 id="strategies-heading">Four ways to return.</h2></div>
        <Link className="product-link" to={DEMO_PATHS.gallery}>Explore the interventions <ArrowUpRight size={15}/></Link></header>
      <div className="product-strategy-list">{strategies.map(([title, description, type]) =>
        <Link key={type} to={`${DEMO_PATHS.gallery}?preview=${type}`} className={type}>
          <span className="strategy-mark" aria-hidden="true"/><strong>{title}</strong><span>{description}</span><ArrowUpRight size={16} aria-hidden="true"/>
        </Link>
      )}</div>
    </section>
    <section className="product-editorial product-width product-method" id="researchers">
      <div><p className="product-label">For researchers</p><h2>A controlled study of interruptions.</h2></div>
      <div><p>The protocol uses counterbalanced conditions across reading and problem-solving sessions. It tracks qualifying interruptions, time away, recovery, completion, and accuracy, with separate participant feedback.</p>
        <Link className="product-link" to="/researcher/dashboard">Open Research Dashboard <ArrowUpRight size={15}/></Link>
      </div>
    </section>
    <section className="product-invitation product-width"><div><h2>Try a three-minute session.</h2><p>Start anonymously and review your own Recovery Journey.</p></div><Link className="tr-button tr-primary" to="/demo">Start Demo</Link></section>
  </main>;
}
