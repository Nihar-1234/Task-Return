import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import Logo from './Logo';

const links = [['Home', 'home'], ['About the Study', 'about'], ['How It Works', 'how-it-works'], ['For Researchers', 'researchers']];
export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { pathname, hash } = useLocation();
  return <header className="nav-shell"><nav className="navbar" aria-label="Main navigation"><Link to="/" className="brand-link" aria-label="TaskReturn home" onClick={() => {setOpen(false); window.scrollTo({top:0, behavior:'smooth'});}}><Logo /></Link><button className="menu-toggle" aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button><div className={`nav-links ${open ? 'is-open' : ''}`}>{links.map(([title,id]) => <Link key={id} to={id === 'home' ? '/' : `/#${id}`} className={(id === 'home' ? pathname === '/' && !hash : hash === `#${id}`) ? 'active' : ''} onClick={() => {setOpen(false); if(id === 'home') window.scrollTo({top:0,behavior:'smooth'});}}>{title}<span className="nav-indicator"/></Link>)}</div></nav></header>;
}
