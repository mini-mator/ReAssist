import React, { useState } from 'react';
import { 
  Search, 
  Settings2, 
  ArrowRight,
  Sparkles
} from 'lucide-react';
import './JournalSelector.css';

interface JournalSelectorProps {
  onSelect: (journal: string) => void;
}

interface JournalPreset {
  id: string;
  name: string;
  publisher: string;
  impactScore: string;
  desc: string;
  strictRules: string[];
}

const JOURNAL_PRESETS: JournalPreset[] = [
  {
    id: 'nature',
    name: 'Nature Portfolio',
    publisher: 'Springer Nature',
    impactScore: 'IF ~55',
    desc: 'High-impact interdisciplinary manuscripts with strict word caps and mandatory raw data availability.',
    strictRules: ['Abstract < 200w', 'Data Mandatory', 'Vancouver']
  },
  {
    id: 'science',
    name: 'Science / AAAS',
    publisher: 'AAAS',
    impactScore: 'IF ~50',
    desc: 'Rigorous empirical reproducibility standards, single-paragraph abstract, and high-res figures.',
    strictRules: ['Abstract < 125w', '300+ DPI', 'Methods S1']
  },
  {
    id: 'cell',
    name: 'Cell / Elsevier',
    publisher: 'Elsevier',
    impactScore: 'IF ~45',
    desc: 'Deep biological mechanisms requiring graphical abstract, STAR Methods, and explicit key resource tables.',
    strictRules: ['STAR Methods', 'Graphical Abs', 'APA 7th']
  },
  {
    id: 'ieee',
    name: 'IEEE Transactions',
    publisher: 'IEEE',
    impactScore: 'IF ~15',
    desc: 'Strict two-column technical formatting, numeric bracket citations [1], and formal author biographies.',
    strictRules: ['Two-Column', 'Numbered [1]', 'Bio & Photo']
  },
  {
    id: 'plos',
    name: 'PLOS ONE / BioMed',
    publisher: 'PLOS',
    impactScore: 'IF ~4',
    desc: 'Open-access primary literature with strict ethical approval statements and full data repositories.',
    strictRules: ['Ethics Statement', 'Open Data', 'No Word Cap']
  }
];

const JournalSelector: React.FC<JournalSelectorProps> = ({ onSelect }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filtered = JOURNAL_PRESETS.filter(j => {
    return j.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
           j.desc.toLowerCase().includes(searchTerm.toLowerCase()) ||
           j.publisher.toLowerCase().includes(searchTerm.toLowerCase());
  });

  return (
    <div className="journal-selector-container">
      <div className="selector-intro-bar">
        <div>
          <h2 className="selector-title">Target Journal</h2>
          <p className="selector-desc">
            Select a target publisher or build custom lab guidelines to tailor the deterministic audit engine.
          </p>
        </div>

        <div className="selector-search-bar">
          <Search size={14} className="search-icon" />
          <input 
            type="text" 
            placeholder="Search journals..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
      </div>

      <div className="journal-grid">
        {filtered.map(j => (
          <div 
            key={j.id} 
            className="journal-card"
            onClick={() => onSelect(j.name)}
          >
            <div className="journal-card-top">
              <span className="journal-publisher-pill">{j.publisher}</span>
              <span className="journal-impact-badge">{j.impactScore}</span>
            </div>

            <h3 className="journal-name">{j.name}</h3>
            <p className="journal-card-desc">{j.desc}</p>

            <div className="strict-rules-strip">
              {j.strictRules.map((rule, idx) => (
                <span key={idx} className="strict-rule-tag">{rule}</span>
              ))}
            </div>

            <div className="journal-card-footer">
              <span>Select Guideline</span>
              <ArrowRight size={13} />
            </div>
          </div>
        ))}

        {/* Custom Guideline Card */}
        <div 
          className="journal-card custom-card"
          onClick={() => onSelect('Custom Journal')}
        >
          <div className="journal-card-top">
            <span className="journal-publisher-pill">Institutional / Lab</span>
            <Sparkles size={14} className="text-muted" />
          </div>

          <h3 className="journal-name">Custom Guideline</h3>
          <p className="journal-card-desc">
            Configure custom word limits, citation formats, ethics policies, and desk-reject rules for your department.
          </p>

          <div className="strict-rules-strip">
            <span className="strict-rule-tag">Custom Word Cap</span>
            <span className="strict-rule-tag">Custom Citation</span>
          </div>

          <div className="journal-card-footer">
            <span>Open Builder</span>
            <Settings2 size={13} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default JournalSelector;
