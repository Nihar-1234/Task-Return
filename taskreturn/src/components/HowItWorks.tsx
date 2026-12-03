import { BarChart3, Bell, Laptop, Zap } from 'lucide-react';
import FeatureCard from './FeatureCard';
export default function HowItWorks() {
  return <section className="features" id="how-it-works" aria-label="How TaskReturn works"><FeatureCard icon={Laptop} title="Complete Tasks" description="Work on reading or problem-solving activities."/><FeatureCard icon={Zap} title="Detect Distractions" description="Tracks when you switch tabs and how long you’re away." purple/><FeatureCard icon={Bell} title="Receive Reminders" description="Shows reminders based on your distraction behavior."/><FeatureCard icon={BarChart3} title="Measure Recovery" description="Evaluates how quickly you return and resume your work."/></section>;
}
