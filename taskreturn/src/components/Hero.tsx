import { ArrowDown, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import HolographicVisualization from './HolographicVisualization';

export default function Hero() {
  return <section className="product-hero product-width" id="home" aria-labelledby="hero-title">
    <div className="product-hero-copy">
      <p className="product-label"><span className="status-light"/> Human-computer interaction research</p>
      <h1 id="hero-title">Task<em>Return</em><br className="hero-break"/><span className="hero-subline">Find your way back.</span></h1>
      <p className="product-intro">What helps students resume their work after a distraction? TaskReturn lets you try the reminders and see how a return is measured.</p>
      <div className="product-actions">
        <Link className="tr-button tr-primary" to="/demo"><Play size={16} fill="currentColor"/><span>Start Demo</span></Link>
        <Link className="tr-button tr-secondary" to="/research/setup"><span>Research Mode</span></Link>
      </div>
    </div>
    <HolographicVisualization/>
    <a className="product-scroll" href="#how-it-works"><ArrowDown size={15}/> How it works</a>
  </section>;
}
