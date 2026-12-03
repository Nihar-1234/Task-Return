import { BellRing, Sprout } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { ReminderTone } from '../../types/session';
import { toneExamples } from './ToneSelection';

export default function ReminderPreview({ tone }: { tone: ReminderTone }) {
  return <div className="reminder-preview"><div className="preview-heading"><span><BellRing size={13}/>LIVE REMINDER PREVIEW</span><i/></div><AnimatePresence mode="wait"><motion.div className={`preview-message tone-${tone}`} key={tone} initial={{opacity:0,y:7,filter:'blur(5px)'}} animate={{opacity:1,y:0,filter:'blur(0px)'}} exit={{opacity:0,y:-6,filter:'blur(4px)'}} transition={{duration:.34}}><span className="preview-sprout"><Sprout size={20}/></span><p>{toneExamples[tone]}</p></motion.div></AnimatePresence></div>;
}
