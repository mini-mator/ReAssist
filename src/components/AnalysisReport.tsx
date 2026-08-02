import React, { useState, useEffect } from 'react';
import { 
  RefreshCw, 
  Terminal, 
  ExternalLink, 
  ChevronDown, 
  ChevronUp, 
  BookOpen, 
  Quote, 
  Copy, 
  Check, 
  FileText
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { VerifiedReplacement } from '../pages/ProjectWorkspace';
import { ForensicAuditResult } from '../utils/manuscriptForensics';
import { ParsedMetrics } from '../utils/manuscriptParser';
import { DeliberationMessage } from '../utils/multiAgentOrchestrator';
import ForensicAuditDashboard from './ForensicAuditDashboard';
import MultiAgentDeliberationMonitor from './MultiAgentDeliberationMonitor';
import './AnalysisReport.css';

interface AnalysisReportProps {
  report: string;
  thoughts?: string;
  isAnalyzing: boolean;
  onReanalyze: () => void;
  verifiedLiterature?: VerifiedReplacement[];
  isFetchingLiterature?: boolean;
  forensics?: ForensicAuditResult | null;
  metrics?: ParsedMetrics | null;
  deliberationMessages?: DeliberationMessage[];
  activeTurn?: number;
  forensicModel?: string;
  domainModel?: string;
  onForensicModelChange?: (model: string) => void;
  onDomainModelChange?: (model: string) => void;
}

const AnalysisReport: React.FC<AnalysisReportProps> = ({ 
  report, 
  thoughts, 
  isAnalyzing, 
  onReanalyze, 
  verifiedLiterature, 
  isFetchingLiterature,
  forensics,
  metrics,
  deliberationMessages = [],
  activeTurn = 0,
  forensicModel = 'llama3.1',
  domainModel = 'llama3.1',
  onForensicModelChange = () => {},
  onDomainModelChange = () => {}
}) => {
  const [isThoughtsExpanded, setIsThoughtsExpanded] = useState<boolean>(true);
  const [copiedThoughts, setCopiedThoughts] = useState<boolean>(false);

  // Auto-expand thoughts while analyzing, allow manual toggle
  useEffect(() => {
    if (isAnalyzing && !report) {
      setIsThoughtsExpanded(true);
    }
  }, [isAnalyzing, report]);

  const handleCopyThoughts = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!thoughts) return;
    navigator.clipboard.writeText(thoughts);
    setCopiedThoughts(true);
    setTimeout(() => setCopiedThoughts(false), 2000);
  };

  return (
    <div className="analysis-report-container">
      {/* ============================================================ */}
      {/* STAGE 1: Dual-Agent Deliberation & Neural Monitor Window */}
      {/* ============================================================ */}
      {(deliberationMessages.length > 0 || isAnalyzing || thoughts) && (
        <section id="stage-reasoning" className="step-monitor-window glass-panel mb-4">
          {deliberationMessages.length > 0 ? (
            <MultiAgentDeliberationMonitor 
              messages={deliberationMessages}
              activeTurn={activeTurn}
              isDeliberating={isAnalyzing}
              forensicModel={forensicModel}
              domainModel={domainModel}
              onForensicModelChange={onForensicModelChange}
              onDomainModelChange={onDomainModelChange}
            />
          ) : (
            <>
              <div 
                className="step-window-header flex-between"
                onClick={() => setIsThoughtsExpanded(!isThoughtsExpanded)}
              >
                <div className="flex-center" style={{ gap: '0.75rem' }}>
                  <span className="step-badge step-1">STEP 01</span>
                  <Terminal size={18} className="text-accent" />
                  <div>
                    <h4 className="step-window-title">Neural Reasoning & Chain-of-Thought Monitor</h4>
                    <span className="text-xs text-muted">
                      Live introspection stream from AI model
                    </span>
                  </div>
                </div>

                <div className="flex-center" style={{ gap: '0.6rem' }}>
                  {isAnalyzing && !report ? (
                    <span className="live-pulse-badge">
                      <span className="pulse-dot" /> Live Reasoning
                    </span>
                  ) : (
                    <span className="status-pill pass">Completed</span>
                  )}

                  {thoughts && (
                    <button 
                      className="btn-icon-subtle" 
                      onClick={handleCopyThoughts}
                      title="Copy Reasoning Trace"
                    >
                      {copiedThoughts ? <Check size={14} className="text-success" /> : <Copy size={14} />}
                    </button>
                  )}

                  <button className="btn-icon-subtle">
                    {isThoughtsExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                </div>
              </div>

              {isThoughtsExpanded && (
                <div className="thought-body scrollable">
                  {thoughts ? (
                    <>
                      {thoughts}
                      {isAnalyzing && !report && <span className="cursor-blink">_</span>}
                    </>
                  ) : (
                    <div className="text-muted flex-center" style={{ padding: '1.5rem 0', gap: '0.5rem' }}>
                      <RefreshCw size={16} className="spinner text-accent" />
                      <span>Initializing local model reasoning context...</span>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* ============================================================ */}
      {/* STAGE 2: Desk-Reject Forensic Shield & Manifest Monitor Window */}
      {/* ============================================================ */}
      {forensics && (
        <section id="stage-forensics" className="step-monitor-window mb-4">
          <div className="step-window-meta flex-between mb-2">
            <div className="flex-center" style={{ gap: '0.5rem' }}>
              <span className="step-badge step-2">STEP 02</span>
              <span className="font-medium text-xs text-muted" style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Zero-Hallucination Deterministic Engine Scan
              </span>
            </div>
            <span className="text-xs text-muted">
              {forensics.passedChecksCount}/5 Engines Clean • Score: {forensics.overallScore}/100
            </span>
          </div>

          <ForensicAuditDashboard forensics={forensics} metrics={metrics} />
        </section>
      )}

      {/* ============================================================ */}
      {/* STAGE 3: Executive Manuscript Audit Report Window */}
      {/* ============================================================ */}
      <section id="stage-report" className="step-monitor-window glass-panel mb-4">
        <div className="step-window-header flex-between">
          <div className="flex-center" style={{ gap: '0.75rem' }}>
            <span className="step-badge step-3">STEP 03</span>
            <FileText size={18} className="text-accent" />
            <div>
              <h4 className="step-window-title">Executive Editorial Audit Report</h4>
              <span className="text-xs text-muted">
                Deep peer-review synthesis, numerical claim audits & journal alignment
              </span>
            </div>
          </div>

          <div className="flex-center" style={{ gap: '0.5rem' }}>
            {!isAnalyzing && report && (
              <button className="btn btn-secondary text-xs" onClick={onReanalyze} style={{ padding: '0.35rem 0.75rem' }}>
                <RefreshCw size={13} /> Re-analyze
              </button>
            )}
            {report ? (
              <span className="status-pill pass">Audit Ready</span>
            ) : isAnalyzing ? (
              <span className="live-pulse-badge">
                <span className="pulse-dot" /> Synthesizing...
              </span>
            ) : null}
          </div>
        </div>

        <div className="step-window-content">
          {report ? (
            <div className="report-document-body">
              <div className="markdown-content">
                <ReactMarkdown>{report}</ReactMarkdown>
              </div>
            </div>
          ) : isAnalyzing ? (
            <div className="generating-audit-card flex-center">
              <RefreshCw size={22} className="spinner text-accent mr-3" />
              <div>
                <div className="font-medium text-sm text-primary">Synthesizing Comprehensive Manuscript Audit...</div>
                <div className="text-xs text-muted">Auditing citations, claim boundaries, and target journal guidelines</div>
              </div>
            </div>
          ) : (
            <div className="text-muted text-sm p-4 text-center">
              Upload a manuscript to generate the executive audit report.
            </div>
          )}
        </div>
      </section>

      {/* ============================================================ */}
      {/* STAGE 4: Europe PMC Verified Primary Literature Window */}
      {/* ============================================================ */}
      {(verifiedLiterature || isFetchingLiterature) && (
        <section id="stage-literature" className="step-monitor-window glass-panel mb-4">
          <div className="step-window-header flex-between">
            <div className="flex-center" style={{ gap: '0.75rem' }}>
              <span className="step-badge step-4">STEP 04</span>
              <BookOpen size={18} className="text-accent" />
              <div>
                <h4 className="step-window-title">Verified Primary Literature Deck</h4>
                <span className="text-xs text-muted">
                  Empirical replacements queried live from Europe PMC with editorial justifications
                </span>
              </div>
            </div>

            <div>
              {isFetchingLiterature ? (
                <span className="live-pulse-badge">
                  <span className="pulse-dot" /> Querying PMC...
                </span>
              ) : verifiedLiterature && verifiedLiterature.length > 0 ? (
                <span className="status-pill pass">{verifiedLiterature.length} Verified</span>
              ) : null}
            </div>
          </div>

          <div className="step-window-content p-4">
            {isFetchingLiterature && (
              <div className="literature-loading-banner flex-center mb-3">
                <RefreshCw size={16} className="spinner text-accent mr-2" />
                <span className="text-sm">Querying Europe PMC for primary research replacements...</span>
              </div>
            )}

            {verifiedLiterature && verifiedLiterature.length > 0 ? (
              <div className="literature-grid">
                {verifiedLiterature.map((vr, idx) => (
                  <div key={idx} className="literature-card">
                    <div className="card-top flex-between mb-2">
                      <span className="replacement-tag">Replaces Review</span>
                      <span className="review-name">{vr.review}</span>
                    </div>

                    {vr.papers.length === 0 ? (
                      <div className="text-sm text-muted p-2">No primary papers retrieved for query.</div>
                    ) : (
                      <div className="papers-list">
                        {vr.papers.map((p, i) => (
                          <div key={i} className="paper-entry">
                            <a 
                              href={p.doi ? `https://doi.org/${p.doi}` : `https://europepmc.org/article/MED/${p.pmid}`} 
                              target="_blank" 
                              rel="noreferrer"
                              className="paper-title"
                            >
                              {p.title}
                              <ExternalLink size={12} className="link-icon" />
                            </a>
                            <div className="paper-meta">
                              <span>{p.authorString}</span> • <span>{p.pubYear}</span>
                              {p.doi && <span className="doi-pill">DOI: {p.doi}</span>}
                            </div>
                          </div>
                        ))}

                        {vr.justification && (
                          <div className="ai-justification-box mt-3">
                            <div className="justification-header flex-center" style={{ justifyContent: 'flex-start', gap: '0.4rem' }}>
                              <Quote size={12} className="text-accent" />
                              <span className="font-medium" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                Editorial Justification
                              </span>
                            </div>
                            <p className="justification-text mt-1">{vr.justification}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : !isFetchingLiterature ? (
              <div className="text-sm text-muted text-center p-3">
                No secondary reviews flagged requiring empirical replacement.
              </div>
            ) : null}
          </div>
        </section>
      )}
    </div>
  );
};

export default AnalysisReport;

