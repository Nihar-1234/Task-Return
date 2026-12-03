import { useRef, useState } from 'react';
import { Activity, Check, Circle, MoreHorizontal, RotateCcw, Sprout, Timer, Zap, MessageCircle, Heart, AlertTriangle } from 'lucide-react';
import LiveWaveform from './LiveWaveform';
import LaptopScene from './LaptopScene';

export default function HolographicVisualization() {
  const root = useRef<HTMLDivElement>(null);
  const [continued, setContinued] = useState(false);
  function parallax(event: React.PointerEvent<HTMLDivElement>) {
    if(event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    root.current?.style.setProperty('--pointer-x', `${((event.clientX - rect.left) / rect.width - .5) * 9}px`);
    root.current?.style.setProperty('--pointer-y', `${((event.clientY - rect.top) / rect.height - .5) * 7}px`);
  }
  return <div className="visualization" ref={root} onPointerMove={parallax} onPointerLeave={() => {root.current?.style.setProperty('--pointer-x','0px');root.current?.style.setProperty('--pointer-y','0px');}} aria-label="Live three-dimensional laptop with animated research visualization">
    <div className="scene-aura"/><LaptopScene/>
    <div className="hologram-layer">
      <div className="neural-label" aria-hidden="true"><span className="neural-crosshair"/>NEURAL ACTIVITY<span>ILLUSTRATIVE MODEL</span></div>
      <div className="distraction-badge badge-message" aria-hidden="true"><MessageCircle size={19}/><span className="badge-ping"/></div>
      <div className="distraction-badge badge-heart" aria-hidden="true"><Heart size={19}/><span className="badge-ping"/></div>
      <div className="distraction-badge badge-alert" aria-hidden="true"><AlertTriangle size={20}/></div>
      <div className="holo-panel session-panel" aria-hidden="true"><div className="panel-heading">SESSION OVERVIEW<MoreHorizontal size={14}/></div><div className="session-item selected"><span className="session-icon"><Sprout size={15}/></span><div><i/><i/></div><span className="micro-tag">ACTIVE</span></div><div className="session-item"><span className="session-icon"><Timer size={15}/></span><div><i/><i/></div><Circle size={10}/></div><div className="session-item"><span className="session-icon"><Activity size={15}/></span><div><i/><i/></div><Circle size={10}/></div></div>
      <div className="holo-panel signals-panel" aria-hidden="true"><div className="panel-heading">REMINDER STRATEGIES<MoreHorizontal size={13}/></div>{['Fixed', 'Adaptive', 'Control'].map((s,i)=><div className="signal" key={s}><span>{s}</span><i style={{'--bar-width':`${[76,92,44][i]}%`} as React.CSSProperties}/></div>)}<div className="panel-bottom">EXPLORING THE RETURN TO FOCUS</div></div>
      <div className="orbital-interface" aria-hidden="true"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="orbit orbit-three"/><span className="orbit-point"/></div>
      <div className="holo-panel recovery-panel" aria-hidden="true"><div className="panel-heading">RECOVERY PATTERN<Activity size={12}/></div><LiveWaveform purple/><div className="chart-labels"><span>AWAY</span><span>RETURN</span><span>RESUME</span></div></div>
      <div className={`reminder-card ${continued ? 'is-continued' : ''}`}><div className="reminder-top"><span/><span/><span/></div><div className="sprout-glow">{continued ? <Check size={36} strokeWidth={1.6}/> : <Sprout size={38} strokeWidth={1.6}/>}</div><div aria-live="polite"><h2>{continued ? 'Back in your flow.' : 'Welcome back!'}</h2><p>{continued ? 'One small step. A fresh start.' : 'Ready to continue your task?'}</p></div><button className="continue-button" onClick={() => {if(!continued) root.current?.dispatchEvent(new Event('taskreturn:resume')); setContinued(!continued);}}>{continued ? <><RotateCcw size={13}/>Replay reminder</> : 'Continue'}</button><span className="reminder-caption">{continued ? 'YOUR TASK IS READY WHEN YOU ARE' : 'A LITTLE NUDGE. A FRESH START.'}</span></div>
      <div className="holo-panel focus-panel" aria-hidden="true"><div className="panel-heading">ACTIVITY SIGNAL<Zap size={12}/></div><LiveWaveform/><div className="chart-labels"><span>00:00</span><span>00:30</span><span>01:00</span></div></div>
    </div>
    <div className="visual-caption"><span className="live-dot"/>LIVE INTERACTIVE VISUALIZATION<span className="caption-divider"/>ILLUSTRATIVE DATA</div>
  </div>;
}
