import React from 'react';
import { BookOpen, Search, Settings } from 'lucide-react';
import './JournalSelector.css';

interface JournalSelectorProps {
  onSelect: (journal: string) => void;
}

const JOURNALS = [
  { id: 'ieee', name: 'IEEE', desc: 'Strict formatting, specific references.' },
  { id: 'nature', name: 'Nature Portfolio', desc: 'Word count limits, data availability.' },
  { id: 'elsevier', name: 'Elsevier', desc: 'Highlights, graphical abstract.' }
];

const JournalSelector: React.FC<JournalSelectorProps> = ({ onSelect }) => {
  return (
    <div className="journal-selector glass-panel">
      <div className="selector-header">
        <BookOpen size={24} className="text-gradient" />
        <h2>Select Target Journal</h2>
        <p className="text-muted">Choose a journal to load its specific guidelines and AI verification rules.</p>
      </div>

      <div className="search-bar">
        <Search size={18} className="text-muted" />
        <input type="text" placeholder="Search journals or publishers..." />
      </div>

      <div className="journal-list">
        {JOURNALS.map(j => (
          <button key={j.id} className="journal-option" onClick={() => onSelect(j.name)}>
            <div className="journal-option-content">
              <h4>{j.name}</h4>
              <p className="text-sm text-muted">{j.desc}</p>
            </div>
            <div className="select-indicator">Select</div>
          </button>
        ))}
      </div>
      
      <div className="custom-builder-cta">
        <div className="flex-center" style={{ gap: '0.75rem', marginBottom: '0.5rem' }}>
          <Settings size={18} className="text-accent" />
          <h4>Custom Guideline Builder</h4>
        </div>
        <p className="text-sm text-muted mb-4">Don't see your journal? Build a custom rule set.</p>
        <button className="btn btn-secondary w-full" onClick={() => onSelect('Custom Journal')}>
          Create Custom Rules
        </button>
      </div>
    </div>
  );
};

export default JournalSelector;
