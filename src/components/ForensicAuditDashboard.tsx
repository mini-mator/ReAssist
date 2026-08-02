import React, { useState } from 'react';
import { 
  ShieldCheck, 
  ShieldAlert, 
  AlertTriangle, 
  XCircle, 
  Layers, 
  Link2, 
  Calculator, 
  EyeOff, 
  Microscope,
  ChevronDown,
  ChevronUp,
  BookOpen,
  Users,
  Image,
  FileCheck
} from 'lucide-react';
import { ForensicAuditResult } from '../utils/manuscriptForensics';
import { ParsedMetrics } from '../utils/manuscriptParser';
import './ForensicAuditDashboard.css';

interface ForensicAuditDashboardProps {
  forensics: ForensicAuditResult;
  metrics?: ParsedMetrics | null;
}

const CATEGORY_CONFIG: Record<string, { label: string; icon: React.ReactNode; description: string }> = {
  figure_table: {
    label: 'Figure & Table Order',
    icon: <Layers size={16} />,
    description: 'Verifies sequential numbering and eliminates orphan callouts.'
  },
  citation_sync: {
    label: 'Bib ↔ Text Cross-Sync',
    icon: <Link2 size={16} />,
    description: 'Ensures 1-to-1 match between in-text citations and reference list.'
  },
  statistics: {
    label: 'Statistical Sanity',
    icon: <Calculator size={16} />,
    description: 'Validates sample sizes, integer percentages, and p-value bounds.'
  },
  claim_scope: {
    label: 'Claim Scope & Spin Guard',
    icon: <Microscope size={16} />,
    description: 'Prevents pre-clinical overstatements and unhedged causal claims.'
  },
  anonymity: {
    label: 'Double-Blind Anonymity',
    icon: <EyeOff size={16} />,
    description: 'Detects funding grants, institutional IRBs, and self-citations.'
  }
};

const ForensicAuditDashboard: React.FC<ForensicAuditDashboardProps> = ({ forensics, metrics }) => {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState<boolean>(true);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getCategoryStatus = (cat: string) => {
    const catIssues = forensics.issues.filter(i => i.category === cat);
    if (catIssues.length === 0) return 'pass';
    if (catIssues.some(i => i.severity === 'critical')) return 'critical';
    return 'warning';
  };

  const displayedIssues = selectedCategory 
    ? forensics.issues.filter(i => i.category === selectedCategory)
    : forensics.issues;

  return (
    <div className="forensic-dashboard glass-panel mb-4">
      {/* Header Bar */}
      <div className="forensic-header flex-between" onClick={() => setIsExpanded(!isExpanded)}>
        <div className="flex-center" style={{ gap: '0.75rem' }}>
          {forensics.issues.length === 0 ? (
            <ShieldCheck size={20} className="text-success" />
          ) : (
            <ShieldAlert size={20} className="text-warning" />
          )}
          <div>
            <h4 style={{ margin: 0, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              Desk-Reject Forensic Shield
              <span className="integrity-score-pill">
                Score: {forensics.overallScore}/100
              </span>
            </h4>
            <span className="text-xs text-muted">
              Deterministic Zero-Hallucination Audit ({forensics.passedChecksCount}/{forensics.totalChecksCount} Engines Clean)
            </span>
          </div>
        </div>

        <div className="flex-center" style={{ gap: '0.5rem' }}>
          <button className="btn-icon text-muted">
            {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="forensic-body">
          {/* Metadata, References & Assets Manifest Strip */}
          {metrics && (
            <div className="manifest-strip-grid mb-3">
              <div className="manifest-pill">
                <span className="manifest-icon"><BookOpen size={14} /></span>
                <div className="manifest-content">
                  <div className="manifest-title">References Format</div>
                  <div className="manifest-val">
                    {metrics.referenceFormatStyle} ({metrics.uniqueReferences} refs)
                  </div>
                </div>
              </div>

              <div className="manifest-pill">
                <span className="manifest-icon"><Users size={14} /></span>
                <div className="manifest-content">
                  <div className="manifest-title">Metadata & ORCIDs</div>
                  <div className="manifest-val">
                    {metrics.hasAffiliations ? 'Affiliated' : 'No Affil.'} • {metrics.orcidCount > 0 ? `${metrics.orcidCount} ORCID` : '0 ORCID'}
                  </div>
                </div>
              </div>

              <div className="manifest-pill">
                <span className="manifest-icon"><Image size={14} /></span>
                <div className="manifest-content">
                  <div className="manifest-title">Assets & Figures</div>
                  <div className="manifest-val">
                    {metrics.figuresDetectedCount} Fig, {metrics.tablesDetectedCount} Tab • {metrics.highResSpecDeclared ? '300+ DPI (Decl.)' : 'Unspecified'}
                  </div>
                </div>
              </div>

              <div className="manifest-pill">
                <span className="manifest-icon"><FileCheck size={14} /></span>
                <div className="manifest-content">
                  <div className="manifest-title">Required Statements</div>
                  <div className="manifest-val">
                    Data: {metrics.hasDataAvailability ? '✓' : '✗'} | COI: {metrics.hasConflictOfInterest ? '✓' : '✗'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 5 Engine Check Pills */}
          <div className="engine-cards-grid">
            {Object.entries(CATEGORY_CONFIG).map(([key, config]) => {
              const status = getCategoryStatus(key);
              const isSelected = selectedCategory === key;
              const issueCount = forensics.issues.filter(i => i.category === key).length;

              return (
                <div 
                  key={key} 
                  className={`engine-card ${status} ${isSelected ? 'selected' : ''}`}
                  onClick={() => setSelectedCategory(isSelected ? null : key)}
                >
                  <div className="engine-card-top flex-between">
                    <span className="engine-icon">{config.icon}</span>
                    <span className={`status-pill ${status}`}>
                      {status === 'pass' ? 'Clean' : `${issueCount} Flagged`}
                    </span>
                  </div>
                  <div className="engine-label">{config.label}</div>
                  <div className="engine-desc">{config.description}</div>
                </div>
              );
            })}
          </div>

          {/* Issue List View */}
          {displayedIssues.length > 0 ? (
            <div className="issues-container mt-4">
              <div className="flex-between mb-2">
                <span className="font-medium text-xs text-muted" style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {selectedCategory ? `Issues in ${CATEGORY_CONFIG[selectedCategory]?.label}` : `Forensic Flags (${displayedIssues.length})`}
                </span>
                {selectedCategory && (
                  <button className="text-xs text-accent" onClick={() => setSelectedCategory(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                    Show All Flags
                  </button>
                )}
              </div>

              <div className="issues-list">
                {displayedIssues.map((issue) => (
                  <div key={issue.id} className={`issue-card ${issue.severity}`}>
                    <div className="issue-header flex-between mb-2">
                      <div className="flex-center" style={{ gap: '0.5rem' }}>
                        {issue.severity === 'critical' ? (
                          <XCircle size={16} className="text-error" />
                        ) : (
                          <AlertTriangle size={16} className="text-warning" />
                        )}
                        <span className="issue-title">{issue.title}</span>
                      </div>
                      <span className="rule-badge">{issue.ruleName}</span>
                    </div>

                    <p className="issue-description mb-2">{issue.description}</p>

                    {issue.contextSnippet && (
                      <div className="snippet-box mb-2">
                        <span className="snippet-label">Manuscript Context:</span>
                        <code className="snippet-text">"{issue.contextSnippet}"</code>
                      </div>
                    )}

                    {issue.suggestedFix && (
                      <div className="fix-box flex-between">
                        <div className="fix-content">
                          <span className="fix-label">Recommended Fix:</span>
                          <span className="fix-text">{issue.suggestedFix}</span>
                        </div>
                        <button 
                          className="btn-copy" 
                          onClick={() => handleCopy(issue.id, issue.suggestedFix!)}
                          title="Copy Fix"
                        >
                          {copiedId === issue.id ? "Copied!" : "Copy Fix"}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="clean-engine-state flex-center mt-3">
              <span className="text-xs text-success">
                ✓ No integrity violations found in {selectedCategory ? CATEGORY_CONFIG[selectedCategory]?.label : 'any forensic category'}.
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ForensicAuditDashboard;
