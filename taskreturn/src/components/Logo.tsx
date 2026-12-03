export default function Logo({ compact = false }: { compact?: boolean }) {
  return <span className={`brand tr-brand ${compact ? 'compact' : ''}`}>
    <svg className="brand-symbol" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <path d="M5 14 20 6l15 8-15 8L5 14Z" fill="currentColor"/>
      <path d="m5 21 15 8 15-8M5 28l15 8 15-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
    <span>TaskReturn</span>
  </span>;
}
