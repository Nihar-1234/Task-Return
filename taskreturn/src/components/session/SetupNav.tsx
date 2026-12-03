import { ArrowLeft, FlaskConical, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import Logo from '../Logo';
import type { SessionMode } from '../../types/session';

export default function SetupNav({ mode }: { mode: SessionMode }) {
  return <header className="setup-nav-shell"><nav className="setup-nav page-width" aria-label="Session setup navigation">
    <Link to="/" className="brand-link" aria-label="TaskReturn home"><Logo/></Link>
    <div className="setup-nav-actions"><span className={`mode-indicator mode-${mode}`}>{mode === 'demo' ? <Sparkles size={14}/> : <FlaskConical size={14}/>} {mode === 'demo' ? 'Demo Mode' : 'Research Mode'}</span><Link to="/" className="return-home"><ArrowLeft size={15}/>Return to Home</Link></div>
  </nav></header>;
}
