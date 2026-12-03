import { useEffect, useId, useRef } from 'react';

export default function LiveWaveform({ purple = false }: { purple?: boolean }) {
  const id = useId().replace(/:/g, '');
  const svg = useRef<SVGSVGElement>(null);
  const line = useRef<SVGPathElement>(null);
  const secondary = useRef<SVGPathElement>(null);
  const area = useRef<SVGPathElement>(null);
  const tracer = useRef<SVGCircleElement>(null);
  const bars = useRef<SVGGElement>(null);
  const elapsed = useRef(0);
  useEffect(() => {
    let frame = 0;
    let previous = performance.now();
    function value(x: number, t: number, offset = 0) {
      return 61 + Math.sin(x * .06 - t * 1.5 + offset) * 8 + Math.sin(x * .11 + t * .6) * 5
        - Math.exp(-Math.pow((x - (110 + Math.sin(t * .52 + offset) * 65)) / 17, 2)) * 36
        - Math.exp(-Math.pow((x - (48 + Math.cos(t * .39) * 30)) / 12, 2)) * 17;
    }
    function draw(t: number) {
      let d = '', other = '';
      for (let i = 0; i <= 80; i++) { const x = i * 3; d += `${i ? 'L' : 'M'}${x},${value(x, t).toFixed(2)}`; other += `${i ? 'L' : 'M'}${x},${value(x, t, 1.4).toFixed(2)}`; }
      line.current?.setAttribute('d', d); secondary.current?.setAttribute('d', other);
      area.current?.setAttribute('d', `${d}L240,85L0,85Z`);
      const x = (t * 28 + 175) % 240;
      tracer.current?.setAttribute('cx', x.toFixed(2)); tracer.current?.setAttribute('cy', value(x, t).toFixed(2));
      if (bars.current) Array.from(bars.current.children).forEach((bar, i) => {
        const y = Math.min(78, value(i * 7, t) + 6); bar.setAttribute('y', y.toFixed(2)); bar.setAttribute('height', (85 - y).toFixed(2));
      });
    }
    draw(elapsed.current);
    function tick(now: number) {
      frame = requestAnimationFrame(tick);
      const delta = Math.min(Math.max((now - previous) / 1000, 0), 1 / 30);
      previous = now;
      elapsed.current += delta;
      draw(elapsed.current);
    }
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); };
  }, []);
  return <svg ref={svg} className={`waveform live-waveform ${purple ? 'purple' : ''}`} viewBox="0 0 240 85" fill="none" aria-hidden="true">
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop stopColor={purple ? '#ca8dff' : '#5ce9ea'} stopOpacity=".48"/><stop offset="1" stopColor="#52c9f5" stopOpacity="0"/></linearGradient></defs>
    <path className="chart-grid" d="M0 20H240M0 43H240M0 66H240M40 0V85M80 0V85M120 0V85M160 0V85M200 0V85"/>
    <g ref={bars} fill={purple ? '#a56cff' : '#4bbfe8'} opacity=".22">{Array.from({ length: 35 }, (_, i) => <rect key={i} x={i * 7} y="65" width="2" height="20" rx="1"/>)}</g>
    <path ref={area} fill={`url(#${id})`}/><path ref={secondary} className="wave-echo"/>
    <path ref={line} className="wave-line"/><circle ref={tracer} r="2" fill="#e0ffff" className="wave-tracer"/>
  </svg>;
}
