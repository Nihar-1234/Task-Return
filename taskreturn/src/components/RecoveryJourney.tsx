import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Crosshair, Pause, Play, RotateCcw } from 'lucide-react';
import type { SessionResult } from '../types/results';
import { formatDuration } from '../utils/resultsMetrics';
import RecoveryJourneyScene, { stationColor } from './RecoveryJourneyScene';
import { awayDuration } from '../utils/resultsMetrics';
import { WEBGL_FALLBACK_COPY } from '../utils/webgl';

class WebGLBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <Fallback /> : this.props.children; }
}

function Fallback() {
  return <p className="journey-fallback">{WEBGL_FALLBACK_COPY.journey}</p>;
}

export default function RecoveryJourney({ result }: { result: SessionResult }) {
  const events = useMemo(() => result.events.filter(event => !event.simulated), [result.events]);
  const duration = result.durationSeconds;
  const measuredBands = useMemo(() => events.flatMap(event => {
    const seconds = event.label === 'Tab returned' ? awayDuration(event) : event.label === 'Task resumed' ? event.durationSeconds : undefined;
    if (seconds === undefined || seconds <= 0 || duration <= 0) return [];
    const end = Math.min(duration, event.elapsedSeconds);
    const start = Math.max(0, end - seconds);
    return [{ id: event.id, left: start / duration * 100, width: (end - start) / duration * 100, hidden: event.label === 'Tab returned' }];
  }), [events, duration]);
  const [cursor, setCursor] = useState(0);
  const [manualIndex, setManualIndex] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [reset, setReset] = useState(0);
  const [unavailable, setUnavailable] = useState(false);
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const clock = useRef(0);
  const automaticIndex = Math.max(0, events.findIndex((_, index) => !events[index + 1] || events[index + 1].elapsedSeconds > cursor));
  const index = manualIndex ?? automaticIndex;
  const event = events[index];
  const intervention = result.interventionRecords.find(record => !record.simulated && record.interventionId === event?.interventionId);
  const seek = (time: number) => { clock.current = time; setCursor(time); setManualIndex(null); };
  const choose = (next: number) => {
    if (!events[next]) return;
    setPlaying(false);
    seek(events[next].elapsedSeconds);
    setManualIndex(next);
  };

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!playing) return;
    let request: number;
    let last = performance.now();
    const step = (now: number) => {
      clock.current = Math.min(duration, clock.current + Math.min((now - last) / 1000, .1) * speed);
      last = now;
      setCursor(clock.current);
      if (clock.current < duration) request = requestAnimationFrame(step);
      else setPlaying(false);
    };
    request = requestAnimationFrame(step);
    return () => cancelAnimationFrame(request);
  }, [playing, speed, duration]);

  return <section className="journey-grid" aria-label="Recovery Journey">
    <div className="journey-panel journey-visual">
      <div className="journey-title">
        <div><h2>Recovery Journey</h2><p>Schematic route · timeline uses recorded elapsed time</p></div>
        {!unavailable && <button className="camera-reset" type="button" onClick={() => setReset(value => value + 1)}><Crosshair size={16} /> Reset camera</button>}
      </div>
      <div className="journey-stage">
        {unavailable ? <Fallback /> : <WebGLBoundary>
          <RecoveryJourneyScene events={events} cursor={cursor} selected={index} reset={reset} reduced={reduced} animate={playing} onUnavailable={() => setUnavailable(true)} />
        </WebGLBoundary>}
        <div className="journey-legend"><span>Visible task time</span><span>Tab hidden</span><span>Measured recovery</span></div>
      </div>
      <div className="journey-transport">
        <button type="button" aria-label="Restart replay" onClick={() => { setPlaying(false); choose(0); }}><RotateCcw size={17} /></button>
        <button type="button" aria-label={playing ? 'Pause replay' : 'Play replay'} disabled={duration <= 0} onClick={() => {
          if (!playing && clock.current >= duration) seek(0);
          setManualIndex(null);
          setPlaying(value => !value);
        }}>{playing ? <Pause size={17} /> : <Play size={17} />}</button>
        <div className="journey-scrub">
          <div className="journey-bands" aria-hidden="true">{measuredBands.map(band =>
            <i key={band.id} className={band.hidden ? 'away-band' : 'recovery-band'} style={{ left: `${band.left}%`, width: `${band.width}%` }} />)}</div>
          <div className="journey-ticks" aria-hidden="true">{events.map(item => <i key={item.id} style={{ left: `${duration ? item.elapsedSeconds / duration * 100 : 0}%`, background: stationColor(item) }} />)}</div>
          <input aria-label="Replay elapsed time" aria-valuetext={formatDuration(cursor)} type="range" min={0} max={duration || 1} step="any" value={cursor} onChange={input => seek(Number(input.target.value))} />
        </div>
        <output>{formatDuration(cursor, 0)} / {formatDuration(duration, 0)}</output>
        <select aria-label="Replay speed" value={speed} onChange={input => setSpeed(Number(input.target.value))}>
          <option value={1}>1×</option><option value={2}>2×</option><option value={4}>4×</option>
        </select>
      </div>
    </div>
    <aside className="journey-panel journey-inspector">
      <h2>Event Inspector</h2>
      {event && <div className="inspected-event" key={event.id} style={{ borderColor: stationColor(event) }}>
        <span>Genuine event · {event.kind}</span>
        <h3>{event.interventionType?.replace('-', ' ') ?? event.label}</h3>
        <time dateTime={new Date(event.time).toISOString()}>{new Date(event.time).toLocaleTimeString()} · +{formatDuration(event.elapsedSeconds)}</time>
        <p>{event.detail}</p>
        {event.durationSeconds !== undefined && <strong>{formatDuration(event.durationSeconds)} {event.label === 'Tab returned' ? 'away' : 'to resume'}</strong>}
        {intervention && event.interventionType && <p>{intervention.method} reminder · {intervention.recoverySeconds === undefined ? 'No measured recovery' : `${formatDuration(intervention.recoverySeconds)} to resume`}</p>}
      </div>}
      <div className="journey-step">
        <button type="button" aria-label="Previous event" disabled={index === 0} onClick={() => choose(index - 1)}><ChevronLeft size={17} /></button>
        <span>{events.length ? index + 1 : 0} / {events.length} events</span>
        <button type="button" aria-label="Next event" disabled={index >= events.length - 1} onClick={() => choose(index + 1)}><ChevronRight size={17} /></button>
      </div>
      <ol className="journey-event-list">
        {events.map((item, itemIndex) => <li key={item.id}><button type="button" aria-current={itemIndex === index ? 'step' : undefined} onClick={() => choose(itemIndex)}>
          <i style={{ background: stationColor(item) }} /><span>{item.interventionType?.replace('-', ' ') ?? item.label}</span><small>{formatDuration(item.elapsedSeconds, 0)}</small>
        </button></li>)}
      </ol>
    </aside>
  </section>;
}
