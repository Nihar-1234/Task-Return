import { lazy, Suspense, useEffect } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { FlaskConical, Play } from 'lucide-react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import DemoPresenterController from './components/DemoPresenterController';
const LandingPage = lazy(() => import('./pages/LandingPage'));
const SessionSetupPage = lazy(() => import('./pages/SessionSetupPage'));
const WorkspacePlaceholder = lazy(() => import('./pages/WorkspacePlaceholder'));
const ResultsPage = lazy(() => import('./pages/ResultsPage'));
const ResearcherDashboard = lazy(() => import('./pages/ResearcherDashboard'));
const DemoPage = lazy(() => import('./pages/DemoPage'));
const DemoQuickStart = lazy(() => import('./pages/DemoQuickStart'));
const InterventionGallery = lazy(() => import('./pages/InterventionGallery'));
function RouteScroll(){const {hash,pathname}=useLocation();useEffect(()=>{if(hash){requestAnimationFrame(()=>document.getElementById(hash.slice(1))?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}));}else window.scrollTo(0,0);},[hash,pathname]);return null;}
function ComingSoon(){return <main className="coming-soon page-width"><div className="research-pill"><FlaskConical size={18}/> TASKRETURN</div><h1>Let’s get you back on track.</h1><p>This page could not be found. Return to the research platform to explore TaskReturn.</p><Link to="/" className="button button-primary"><Play size={18}/>Back to TaskReturn</Link></main>;}
export default function App(){const {pathname}=useLocation();const focused=pathname.startsWith('/demo')||pathname==='/research/setup'||pathname==='/workspace'||pathname==='/results'||pathname==='/researcher/dashboard'||pathname.startsWith('/symposium');return <><a href="#main-content" className="skip-link">Skip to content</a><RouteScroll/>{!focused&&<Navbar/>}<div id="main-content"><Suspense fallback={<main className="route-loading">Loading TaskReturn…</main>}><Routes><Route path="/" element={<LandingPage/>}/><Route path="/demo" element={<DemoPage/>}/><Route path="/demo/quick" element={<DemoQuickStart/>}/><Route path="/demo/customize" element={<SessionSetupPage mode="demo"/>}/><Route path="/demo/interventions" element={<InterventionGallery/>}/><Route path="/research/setup" element={<SessionSetupPage mode="research"/>}/><Route path="/workspace" element={<WorkspacePlaceholder/>}/><Route path="/results" element={<ResultsPage/>}/><Route path="/researcher/dashboard" element={<ResearcherDashboard/>}/><Route path="/symposium" element={<Navigate to="/demo" replace/>}/><Route path="/symposium/live" element={<Navigate to="/demo/quick" replace/>}/><Route path="/symposium/interventions" element={<Navigate to="/demo/interventions" replace/>}/><Route path="*" element={<ComingSoon/>}/></Routes></Suspense></div><DemoPresenterController/>{!focused&&<div className="page-width"><Footer/></div>}</>;}
