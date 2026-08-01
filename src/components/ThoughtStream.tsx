import React, { useState, useEffect } from 'react';
import { Activity, CheckCircle, Search, Zap, Database } from 'lucide-react';
import './ThoughtStream.css';

const THOUGHT_STEPS = [
  { icon: Search, title: "Mapping citation patterns", desc: "Analyzing the manuscript draft to pinpoint every quantitative assertion, numerical metric, and reliance on heavily cited secondary reviews." },
  { icon: Database, title: "Verifying empirical claims", desc: "Cross-checking extracted metrics against foundational literature to resolve over-reliance on secondary reviews." },
  { icon: Zap, title: "Automating manuscript data extraction", desc: "Building programmatic text parsing scripts to systematically segment the full manuscript draft." },
  { icon: Activity, title: "Executing quantitative audits", desc: "Evaluating the automated extraction output to flag any unverified empirical metrics." },
  { icon: Search, title: "Uncovering Primary Experimental Evidence", desc: "Evaluating the underlying experimental studies supporting the manuscript." },
  { icon: CheckCircle, title: "Resolving Citation Gaps", desc: "Resolving information gaps related to precise physiological metrics." },
  { icon: Database, title: "Uncovering Strain-Specific Vesicle Therapeutics", desc: "Analyzing recent findings on bacterial extracellular vesicles." },
  { icon: Zap, title: "Finalizing Verification", desc: "Synthesizing all verified empirical data, DOIs, and literature references to compile the final narrative review report." }
];

export const ThoughtStream: React.FC = () => {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    // Cycle through thoughts every 2.5 seconds
    const interval = setInterval(() => {
      setCurrentIndex(prev => {
        if (prev < THOUGHT_STEPS.length - 1) return prev + 1;
        return prev;
      });
    }, 2500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="thought-stream-container">
      {THOUGHT_STEPS.map((step, index) => {
        const Icon = step.icon;
        const isActive = index === currentIndex;
        const isPast = index < currentIndex;
        
        if (index > currentIndex) return null; // Don't show future thoughts yet
        
        return (
          <div key={index} className={`thought-step ${isActive ? 'active' : ''} ${isPast ? 'past' : ''}`}>
            <div className="thought-icon">
              {isPast ? <CheckCircle size={16} className="text-success" style={{ color: '#4CAF50' }} /> : <Icon size={16} className="text-accent spinner-if-active" />}
            </div>
            <div className="thought-content">
              <h5 className="thought-title">{step.title}</h5>
              {isActive && <p className="thought-desc">{step.desc}</p>}
            </div>
          </div>
        );
      })}
    </div>
  );
};
