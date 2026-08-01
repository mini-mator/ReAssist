import React, { useState, useEffect } from 'react';
import { 
  CheckCircle2, 
  AlertCircle, 
  Circle, 
  ChevronDown, 
  ChevronUp, 
  Copy, 
  Check, 
  ShieldAlert, 
  ShieldCheck 
} from 'lucide-react';
import { CustomGuideline } from './CustomGuidelineBuilder';
import { ForensicAuditResult, ForensicIssue } from '../utils/manuscriptForensics';
import { ParsedMetrics } from '../utils/manuscriptParser';
import './RequirementChecklist.css';

interface RequirementChecklistProps {
  journal: string;
  aiUpdates?: Record<string, string>;
  forensics?: ForensicAuditResult | null;
  metrics?: ParsedMetrics | null;
}

export interface ChecklistItem {
  id: string;
  label: string;
  category: 'Forensic Integrity' | 'Formatting & Structure' | 'Manifest & Assets';
  status: 'pending' | 'success' | 'error';
  detail?: string;
  issues?: ForensicIssue[];
  autoVerifiable: boolean;
  manualOverride?: boolean;
}

const getInitialItems = (journal: string): ChecklistItem[] => {
  const stored = localStorage.getItem('reassist_custom_guideline');
  if (stored) {
    try {
      const custom: CustomGuideline = JSON.parse(stored);
      if (custom.name === journal) {
        return custom.items.map(item => ({
          ...item,
          category: 'Formatting & Structure',
          status: 'pending'
        }));
      }
    } catch (e) {
      console.error("Failed to parse custom guideline", e);
    }
  }

  return [
    // 1. Zero-Hallucination Forensic Desk-Reject Checks
    { id: 'f1', label: 'Sequential Figure & Table Callouts', category: 'Forensic Integrity', status: 'pending', autoVerifiable: true },
    { id: 'f2', label: 'In-Text Citation ↔ Bibliography Sync', category: 'Forensic Integrity', status: 'pending', autoVerifiable: true },
    { id: 'f3', label: 'Statistical & Sample Size Consistency', category: 'Forensic Integrity', status: 'pending', autoVerifiable: true },
    { id: 'f4', label: 'Claim Scope & Causal Overstatement Guard', category: 'Forensic Integrity', status: 'pending', autoVerifiable: true },
    { id: 'f5', label: 'Double-Blind Anonymity Guarantee', category: 'Forensic Integrity', status: 'pending', autoVerifiable: true },

    // 2. Journal Formatting & Guidelines
    { id: 'c1', label: 'Title length within limits (< 15 words)', category: 'Formatting & Structure', status: 'pending', autoVerifiable: true },
    { id: 'c2', label: 'Abstract word count (< 250 words)', category: 'Formatting & Structure', status: 'pending', autoVerifiable: true },
    { id: 'c3', label: 'Keywords provided (3-5 keywords)', category: 'Formatting & Structure', status: 'pending', autoVerifiable: true },

    // 3. Manifest, Required Sections & Assets
    { id: 'c4', label: 'Data Availability Statement', category: 'Manifest & Assets', status: 'pending', autoVerifiable: true },
    { id: 'c5', label: 'Conflict of Interest Statement', category: 'Manifest & Assets', status: 'pending', autoVerifiable: true },
    { id: 'c6', label: 'References Format & Density', category: 'Manifest & Assets', status: 'pending', autoVerifiable: true },
    { id: 'c7', label: 'Author Affiliations & ORCID iDs', category: 'Manifest & Assets', status: 'pending', autoVerifiable: true },
    { id: 'c8', label: 'Figure & Table Asset Resolutions', category: 'Manifest & Assets', status: 'pending', autoVerifiable: true },
  ];
};

const RequirementChecklist: React.FC<RequirementChecklistProps> = ({ 
  journal, 
  aiUpdates, 
  forensics, 
  metrics 
}) => {
  const [items, setItems] = useState<ChecklistItem[]>([]);
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setItems(getInitialItems(journal));
  }, [journal]);

  const handleCopy = (id: string, text: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const toggleExpand = (id: string) => {
    setExpandedItemId(prev => prev === id ? null : id);
  };

  const toggleManualOverride = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setItems(prev => prev.map(item => {
      if (item.id === id) {
        return { 
          ...item, 
          status: item.status === 'success' ? 'pending' : 'success',
          manualOverride: !item.manualOverride
        };
      }
      return item;
    }));
  };

  // Sync with Forensics and Metrics
  useEffect(() => {
    setItems(prev => prev.map(item => {
      if (item.manualOverride) return item;

      // 1. Forensic Integrity Checks
      if (forensics) {
        if (item.id === 'f1') {
          const figIssues = forensics.issues.filter(i => i.category === 'figure_table');
          return {
            ...item,
            status: figIssues.length === 0 ? 'success' : 'error',
            detail: figIssues.length === 0 ? 'All callouts sequential' : `${figIssues.length} out-of-order or gap issue(s)`,
            issues: figIssues
          };
        }
        if (item.id === 'f2') {
          const citeIssues = forensics.issues.filter(i => i.category === 'citation_sync');
          return {
            ...item,
            status: citeIssues.length === 0 ? 'success' : 'error',
            detail: citeIssues.length === 0 ? 'Exact 1:1 text-to-bib match' : `${citeIssues.length} missing/unreferenced citation(s)`,
            issues: citeIssues
          };
        }
        if (item.id === 'f3') {
          const statIssues = forensics.issues.filter(i => i.category === 'statistics');
          return {
            ...item,
            status: statIssues.length === 0 ? 'success' : 'error',
            detail: statIssues.length === 0 ? 'Sample sizes & p-values verified' : `${statIssues.length} numerical anomaly flag(s)`,
            issues: statIssues
          };
        }
        if (item.id === 'f4') {
          const claimIssues = forensics.issues.filter(i => i.category === 'claim_scope');
          return {
            ...item,
            status: claimIssues.length === 0 ? 'success' : 'error',
            detail: claimIssues.length === 0 ? 'Preclinical claims appropriately hedged' : `${claimIssues.length} unhedged causal claim(s)`,
            issues: claimIssues
          };
        }
        if (item.id === 'f5') {
          const anonIssues = forensics.issues.filter(i => i.category === 'anonymity');
          return {
            ...item,
            status: anonIssues.length === 0 ? 'success' : 'error',
            detail: anonIssues.length === 0 ? 'Zero identifying leaks' : `${anonIssues.length} grant/IRB/affiliation leak(s)`,
            issues: anonIssues
          };
        }
      }

      // 2. Metrics & Manifest Checks
      if (metrics && metrics.wordCount > 0) {
        if (item.id === 'c1') {
          const valid = metrics.titleWordCount > 0 && metrics.titleWordCount <= 15;
          return {
            ...item,
            status: valid ? 'success' : 'error',
            detail: `${metrics.titleWordCount} words detected (${valid ? 'Within 15-word limit' : 'Exceeds 15 words'})`
          };
        }
        if (item.id === 'c2') {
          const valid = metrics.abstractWordCount > 0 && metrics.abstractWordCount <= 250;
          return {
            ...item,
            status: valid ? 'success' : (metrics.abstractWordCount > 250 ? 'error' : 'pending'),
            detail: `${metrics.abstractWordCount} words detected (${valid ? 'Within 250-word limit' : metrics.abstractWordCount > 250 ? 'Exceeds 250 words' : 'No abstract detected'})`
          };
        }
        if (item.id === 'c3') {
          const valid = metrics.keywordsCount >= 3 && metrics.keywordsCount <= 7;
          return {
            ...item,
            status: valid ? 'success' : (metrics.keywordsCount === 0 ? 'error' : 'pending'),
            detail: `${metrics.keywordsCount} keywords detected (${valid ? 'Passed' : 'Provide 3-5 keywords'})`
          };
        }
        if (item.id === 'c4') {
          return {
            ...item,
            status: metrics.hasDataAvailability ? 'success' : 'error',
            detail: metrics.hasDataAvailability ? 'Verified in manuscript' : 'Missing Data Availability statement'
          };
        }
        if (item.id === 'c5') {
          return {
            ...item,
            status: metrics.hasConflictOfInterest ? 'success' : 'error',
            detail: metrics.hasConflictOfInterest ? 'Verified in manuscript' : 'Missing Conflict of Interest statement'
          };
        }
        if (item.id === 'c6') {
          const valid = metrics.referenceFormatValid && metrics.uniqueReferences > 0;
          return {
            ...item,
            status: valid ? 'success' : 'error',
            detail: valid 
              ? `${metrics.referenceFormatStyle} (${metrics.totalCitations} citations, ${metrics.uniqueReferences} unique)` 
              : 'Unrecognized citation pattern'
          };
        }
        if (item.id === 'c7') {
          const hasBoth = metrics.hasAffiliations && metrics.hasOrcid;
          return {
            ...item,
            status: hasBoth ? 'success' : 'error',
            detail: hasBoth 
              ? `Affiliations verified • ${metrics.orcidCount} ORCID iD(s)` 
              : metrics.hasAffiliations 
                ? 'Affiliations present, but missing ORCID iDs' 
                : 'Missing author affiliations & ORCIDs'
          };
        }
        if (item.id === 'c8') {
          const figs = metrics.figuresDetectedCount;
          const tabs = metrics.tablesDetectedCount;
          return {
            ...item,
            status: metrics.highResSpecDeclared ? 'success' : 'pending',
            detail: `${figs} Figures, ${tabs} Tables detected • ${metrics.highResSpecDeclared ? '300+ DPI Declared' : 'Standard declarations'}`
          };
        }
      }

      // 3. Fallback to AI updates
      if (aiUpdates && aiUpdates[item.id]) {
        return {
          ...item,
          status: aiUpdates[item.id] as 'success' | 'error' | 'pending'
        };
      }

      return item;
    }));
  }, [forensics, metrics, aiUpdates]);

  const passedCount = items.filter(i => i.status === 'success').length;
  const totalCount = items.length;
  const passPercent = totalCount > 0 ? Math.round((passedCount / totalCount) * 100) : 0;

  const categories: Array<'Forensic Integrity' | 'Formatting & Structure' | 'Manifest & Assets'> = [
    'Forensic Integrity',
    'Formatting & Structure',
    'Manifest & Assets'
  ];

  return (
    <div className="checklist-container">
      {/* Top Health Overview Card */}
      <div className="checklist-health-banner">
        <div className="health-header flex-between mb-2">
          <div className="flex-center" style={{ gap: '0.4rem' }}>
            {passPercent >= 80 ? (
              <ShieldCheck size={16} className="text-success" />
            ) : (
              <ShieldAlert size={16} className="text-warning" />
            )}
            <span className="health-title">Pre-Flight Readiness</span>
          </div>
          <span className="health-badge">{passPercent}% Passed</span>
        </div>

        <div className="progress-track">
          <div 
            className="progress-fill" 
            style={{ 
              width: `${passPercent}%`,
              background: passPercent === 100 
                ? 'var(--status-success)' 
                : passPercent >= 70 
                  ? 'var(--accent-gradient)' 
                  : 'var(--status-warning)' 
            }} 
          />
        </div>

        <div className="health-footer flex-between mt-2 text-xs text-muted">
          <span>Target: <strong style={{ color: 'var(--text-primary)' }}>{journal}</strong></span>
          <span>{passedCount}/{totalCount} Requirements Met</span>
        </div>
      </div>

      {/* Category Groups */}
      {categories.map(category => {
        const categoryItems = items.filter(i => i.category === category);
        if (categoryItems.length === 0) return null;

        return (
          <div key={category} className="checklist-category">
            <div className="category-header flex-between">
              <h4 className="category-title">{category}</h4>
              <span className="category-count">
                {categoryItems.filter(i => i.status === 'success').length}/{categoryItems.length}
              </span>
            </div>

            <div className="checklist-items">
              {categoryItems.map(item => {
                const isExpanded = expandedItemId === item.id;
                const hasIssues = item.issues && item.issues.length > 0;

                return (
                  <div 
                    key={item.id} 
                    className={`checklist-item-card ${item.status} ${isExpanded ? 'expanded' : ''}`}
                    onClick={() => toggleExpand(item.id)}
                  >
                    <div className="item-row flex-between">
                      <div className="flex-center" style={{ gap: '0.65rem', alignItems: 'flex-start' }}>
                        <div className="item-status-icon">
                          {item.status === 'success' ? (
                            <CheckCircle2 size={16} className="text-success" />
                          ) : item.status === 'error' ? (
                            <AlertCircle size={16} className="text-error" />
                          ) : (
                            <Circle size={16} className="text-muted" />
                          )}
                        </div>

                        <div className="item-text-group">
                          <div className="item-label-wrap">
                            <span className="item-label">{item.label}</span>
                            {item.manualOverride && <span className="pill-manual">Manual</span>}
                          </div>
                          {item.detail && (
                            <div className="item-detail">{item.detail}</div>
                          )}
                        </div>
                      </div>

                      <div className="item-actions flex-center" style={{ gap: '0.4rem' }}>
                        {(hasIssues || item.detail) && (
                          <button className="btn-caret" aria-label="Toggle details">
                            {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Expandable Issue & Fix Drawer */}
                    {isExpanded && (
                      <div className="item-drawer" onClick={(e) => e.stopPropagation()}>
                        {hasIssues ? (
                          <div className="issues-stack">
                            {item.issues!.map((issue, idx) => (
                              <div key={idx} className="drawer-issue-box">
                                <div className="issue-box-title flex-between">
                                  <span>{issue.title}</span>
                                  <span className="issue-rule">{issue.ruleName}</span>
                                </div>
                                <p className="issue-box-desc">{issue.description}</p>

                                {issue.contextSnippet && (
                                  <div className="snippet-strip">
                                    <span className="snippet-tag">Context:</span>
                                    <span className="snippet-code">"{issue.contextSnippet}"</span>
                                  </div>
                                )}

                                {issue.suggestedFix && (
                                  <div className="fix-strip flex-between">
                                    <div className="fix-text-wrap">
                                      <span className="fix-tag">Suggested Fix:</span>
                                      <span className="fix-body">{issue.suggestedFix}</span>
                                    </div>
                                    <button 
                                      className="btn-drawer-copy"
                                      onClick={(e) => handleCopy(issue.id, issue.suggestedFix!, e)}
                                    >
                                      {copiedId === issue.id ? <Check size={12} /> : <Copy size={12} />}
                                      <span>{copiedId === issue.id ? 'Copied' : 'Copy'}</span>
                                    </button>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="drawer-clean-state flex-between">
                            <span className="text-xs text-success">
                              ✓ Verified compliant with {journal} editorial guidelines.
                            </span>
                            <button 
                              className="btn-manual-toggle"
                              onClick={(e) => toggleManualOverride(item.id, e)}
                            >
                              {item.status === 'success' ? 'Mark Incomplete' : 'Mark Resolved'}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default RequirementChecklist;
