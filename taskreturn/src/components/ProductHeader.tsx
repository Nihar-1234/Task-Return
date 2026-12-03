import { Link } from 'react-router-dom';
import Logo from './Logo';

export default function ProductHeader({ context, back }: { context: string; back?: { to: string; label: string } }) {
  return <header className="tr-header">
    <Link to="/" aria-label="TaskReturn home"><Logo compact/></Link>
    <div><span>{context}</span>{back && <Link to={back.to}>{back.label}</Link>}</div>
  </header>;
}
