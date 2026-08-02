import React, { useState } from 'react';
import { 
  Search, 
  Settings2, 
  Award, 
  Check, 
  ArrowRight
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
  badgeColor: string;
}

const JOURNAL_PRESETS: JournalPreset[] = [
  {
    id: 'nature',
    name: 'Nature Portfolio',
    publisher: 'Springer Nature',
    impactScore: 'IF: ~50-65',
    desc: 'High-impact interdisciplinary manuscripts with strict word caps and mandatory raw data availability.',
    strictRules: ['Abstract < 200 words', 'Data Availability Mandatory', 'Vancouver References'],
    badgeColor: 'blue'
  },
  {
    id: 'science',
    name: 'Science / AAAS',
    publisher: 'American Association for the Advancement of Science',
    impactScore: 'IF: ~45-55',
    desc: 'Rigorous empirical reproducibility standards, single-paragraph unstructured abstract, and high-res figures.',
    strictRules: ['Abstract < 125 words', '300+ DPI Figures', 'Materials & Methods S1'],
    badgeColor: 'cyan'
  },
  {
    id: 'cell',
    name: 'Cell / Elsevier',
    publisher: 'Elsevier Science Direct',
    impactScore: 'IF: ~40-60',
    desc: 'Deep biological mechanisms requiring graphical abstract, STAR Methods, and explicit key resource tables.',
    strictRules: ['STAR Methods Table', 'Graphical Abstract Required', 'APA 7th References'],
    badgeColor: 'teal'
  },
  {
    id: 'ieee',
    name: 'IEEE Transactions',
    publisher: 'Institute of Electrical and Electronics Engineers',
    impactScore: 'IF: ~8-20',
    desc: 'Strict two-column technical formatting, numeric bracket citations [1], and formal author biographies.',
    strictRules: ['Two-Column Layout', 'Numbered [1] Citations', 'Author Bio & Photos'],
    badgeColor: 'indigo'
  },
  {
    id: 'plos',
    name: 'PLOS ONE / BioMed',
    publisher: 'Public Library of Science',
    impactScore: 'IF: ~3-10',
    desc: 'Open-access primary literature with strict ethical approval statements, protocol registrations, and full data repositories.',
    strictRules: ['Ethics / IRB Statement', 'Open Data Repository', 'No Word Limits'],
    badgeColor: 'purple'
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
      {/* Header Banner */}
      <div className="selector-hero glass-panel">
        <div className="selector-hero-badge">
          <Award size={14} />
          <span>Stage 01: Editorial Policy & Specification Target</span>
        </div>
        <h2 className="selector-title">Select Target Journal Specification</h2>
        <p className="selector-desc">
          ReAssist will calibrate its deterministic AST checks, reference synchronizer, and dual-agent reviewer personas to your journal's exact editorial policies.
        </p>

        {/* Search & Filter Bar */}
        <div className="selector-search-bar">
          <Search size={18} className="search-icon" />
          <input 
            type="text" 
            placeholder="Search journal name, publisher, or formatting guidelines..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
      </div>

      {/* Preset Cards Grid */}
      <div className="journal-grid">
        {filtered.map(j => (
          <div key={j.id} className="journal-card glass-panel" onClick={() => onSelect(j.name)}>
            <div className="journal-card-top flex-between">
              <span className={`publisher-badge ${j.badgeColor}`}>
                {j.publisher}
              </span>
              <span className="impact-pill font-mono">{j.impactScore}</span>
            </div>

            <h3 className="journal-name">{j.name}</h3>
            <p className="journal-desc">{j.desc}</p>

            <div className="rules-tag-list">
              {j.strictRules.map((rule, idx) => (
                <span key={idx} className="rule-tag">
                  <Check size={12} className="text-success" />
                  <span>{rule}</span>
                </span>
              ))}
            </div>

            <div className="journal-card-action flex-between">
              <span className="apply-label">Apply Journal Calibration</span>
              <div className="apply-btn-arrow">
                <ArrowRight size={15} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Custom Rules Enterprise Banner */}
      <div className="custom-builder-banner glass-panel">
        <div className="custom-banner-left">
          <div className="custom-icon-box">
            <Settings2 size={24} className="text-cyan" />
          </div>
          <div>
            <h4 className="custom-banner-title">Custom Editorial Guideline & Lab Protocol Builder</h4>
            <p className="custom-banner-subtitle">
              Configure tailored word caps, specialized reference schemas, institutional IRB rules, or internal lab peer-review standards.
            </p>
          </div>
        </div>
        <button className="btn btn-secondary custom-launch-btn" onClick={() => onSelect('Custom Journal')}>
          <Settings2 size={16} /> Configure Custom Preset
        </button>
      </div>
    </div>
  );
};

export default JournalSelector;
