import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Download, Edit2 } from 'lucide-react';
import ManuscriptUploader from '../components/ManuscriptUploader';
import AnalysisReport from '../components/AnalysisReport';
import RequirementChecklist from '../components/RequirementChecklist';
import JournalSelector from '../components/JournalSelector';
import CustomGuidelineBuilder, { CustomGuideline } from '../components/CustomGuidelineBuilder';
import ModelManager from '../components/ModelManager';
import { parseManuscript, ParsedMetrics } from '../utils/manuscriptParser';
import { streamOllamaAnalysis, checkModelExists, fetchOllamaChecklist } from '../utils/ollamaClient';
import { getAuditSystemPrompt, getChecklistSystemPrompt } from '../utils/prompts';
import { getProject, saveProject } from '../utils/projectService';
import { exportToPdf } from '../utils/exportService';
import ReportTemplate from '../components/ReportTemplate';
import { Project } from '../types';
import { fetchVerifiedLiterature, VerifiedPaper } from '../utils/europePmcClient';
import { runManuscriptForensicAudit, ForensicAuditResult } from '../utils/manuscriptForensics';
import './ProjectWorkspace.css';

export interface VerifiedReplacement {
  review: string;
  query: string;
  papers: VerifiedPaper[];
  justification: string;
}

const ProjectWorkspace: React.FC = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  
  const [title, setTitle] = useState<string>('Untitled Project');
  const [journal, setJournal] = useState<string | null>(null);
  const [manuscriptText, setManuscriptText] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiReport, setAiReport] = useState<string>('');
  const [aiThoughts, setAiThoughts] = useState<string>('');
  const [checklistUpdates, setChecklistUpdates] = useState<Record<string, string>>({});
  const [customGuideline, setCustomGuideline] = useState<CustomGuideline | null>(null);
  const [forensics, setForensics] = useState<ForensicAuditResult | null>(null);
  const [metrics, setMetrics] = useState<ParsedMetrics | null>(null);
  
  const [verifiedLiterature, setVerifiedLiterature] = useState<VerifiedReplacement[]>([]);
  const [isFetchingLiterature, setIsFetchingLiterature] = useState(false);
  
  const [modelReady, setModelReady] = useState<boolean | null>(null);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  
  const isInitialLoad = useRef(true);
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const init = async () => {
      const exists = await checkModelExists('llama3.1');
      setModelReady(exists);

      if (projectId && projectId !== 'new') {
        const project = getProject(projectId);
        if (project) {
          setTitle(project.title);
          setJournal(project.journal);
          setManuscriptText(project.manuscriptText);
          setAiReport(project.aiReport);
          setChecklistUpdates(project.checklistUpdates);
          setCustomGuideline(project.customGuideline);
          if (project.manuscriptText) {
            setForensics(runManuscriptForensicAudit(project.manuscriptText));
            setMetrics(parseManuscript(project.manuscriptText));
          }
        } else {
          navigate('/'); // Project not found
        }
      }
      isInitialLoad.current = false;
    };
    init();
  }, [projectId, navigate]);

  const handleSave = useCallback(() => {
    setIsSaving(true);
    
    // Calculate basic progress (simplified: 100% if aiReport exists, otherwise 0%)
    // A real implementation would calculate based on actual checklist items passed
    let progress = 0;
    if (manuscriptText) progress = 50;
    if (aiReport && Object.keys(checklistUpdates).length > 0) progress = 100;

    const newId = projectId === 'new' ? crypto.randomUUID() : projectId!;
    
    const projectData: Project = {
      id: newId,
      title,
      journal,
      manuscriptText,
      aiReport,
      checklistUpdates,
      customGuideline,
      updatedAt: Date.now(),
      progress
    };

    saveProject(projectData);
    
    if (projectId === 'new') {
      navigate(`/workspace/${newId}`, { replace: true });
    }
    
    setTimeout(() => setIsSaving(false), 500);
  }, [projectId, title, journal, manuscriptText, aiReport, checklistUpdates, customGuideline, navigate]);

  // Debounced Auto-Save
  useEffect(() => {
    if (isInitialLoad.current) return;
    if (!journal && !manuscriptText && title === 'Untitled Project') return; // Don't auto-save completely empty projects
    
    const timer = setTimeout(() => {
      handleSave();
    }, 2000);

    return () => clearTimeout(timer);
  }, [title, journal, manuscriptText, aiReport, checklistUpdates, customGuideline, handleSave]);

  const handleExport = async () => {
    if (!reportRef.current) return;
    setIsExporting(true);
    try {
      const filename = `${title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_audit_report.pdf`;
      await exportToPdf(reportRef.current, filename);
    } catch (e) {
      console.error(e);
      alert("Failed to export PDF.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleUpload = async (text: string) => {
    setManuscriptText(text);
    const forensicAudit = runManuscriptForensicAudit(text);
    setForensics(forensicAudit);
    
    setIsAnalyzing(true);
    setAiReport('');
    setAiThoughts('');
    setChecklistUpdates({});
    setVerifiedLiterature([]);
    
    if (title === 'Untitled Project') {
      // Auto-generate a title from the first few words
      const words = text.split(' ').slice(0, 5).join(' ');
      setTitle(words + '...');
    }

    const parsedMetrics = parseManuscript(text);
    setMetrics(parsedMetrics);
    
    const userPrompt = `
**CITATION METRICS:**
- Total Citations: ${parsedMetrics.totalCitations}
- Unique References: ${parsedMetrics.uniqueReferences}
- Top 5 Cited: ${parsedMetrics.topReferences.map(r => `${r.id} (${r.count} times)`).join(', ')}

**MANUSCRIPT TEXT:**
${text}

---
**CRITICAL INSTRUCTIONS FOR AI:**
1. You have been provided the FULL manuscript text above, not an excerpt.
2. You MUST find and extract the inline reviewer brackets (e.g., [DR1], [A4]). They are hidden in the text. DO NOT invent comments that are not explicitly written in the brackets.
3. You MUST find the Data Availability and Conflict of Interest statements (they are typically at the very end of the text).
`;

    await streamOllamaAnalysis(
      getAuditSystemPrompt(customGuideline),
      userPrompt,
      (chunk) => {
        // Parse <think> block
        const startIdx = chunk.indexOf('<think>');
        const endIdx = chunk.indexOf('</think>');
        
        if (startIdx !== -1 && endIdx !== -1) {
          // Model finished thinking and started report
          const thoughtContent = chunk.substring(startIdx + 7, endIdx);
          const reportContent = chunk.substring(endIdx + 8);
          setAiThoughts(thoughtContent.trim());
          setAiReport(reportContent.trim());
        } else if (startIdx !== -1) {
          // Model is still thinking
          const thoughtContent = chunk.substring(startIdx + 7);
          setAiThoughts(thoughtContent.trim());
          setAiReport(''); // Force report empty while thinking
        } else {
          // Model hasn't output <think> yet (e.g. streaming <thin...) or didn't use it
          // Wait to see if it's a partial tag. If it is, it'll get caught in the next chunk.
          // For now, we can just put it in thoughts so it doesn't trigger the report view early.
          if (chunk.trim().length < 20 && chunk.trim().startsWith('<')) {
            setAiThoughts(chunk.trim());
            setAiReport('');
          } else {
            setAiReport(chunk);
          }
        }
      },
      async (fullText) => {
        setIsAnalyzing(false);
        let finalReport = fullText;
        
        const startIdx = fullText.indexOf('<think>');
        const endIdx = fullText.indexOf('</think>');
        
        if (startIdx !== -1 && endIdx !== -1) {
          setAiThoughts(fullText.substring(startIdx + 7, endIdx).trim());
          finalReport = fullText.substring(endIdx + 8).trim();
        }

        // Look for the JSON block at the end
        const jsonMatch = finalReport.match(/```json\s*([\s\S]*?)```/);
        let queries: {review: string, query: string}[] = [];
        if (jsonMatch) {
          try {
            const parsed = JSON.parse(jsonMatch[1]);
            if (parsed.queries && Array.isArray(parsed.queries)) {
              queries = parsed.queries;
              // Remove the JSON block from the report so it doesn't show in UI
              finalReport = finalReport.replace(/```json\s*([\s\S]*?)```/, '').trim();
            }
          } catch (e) {
            console.error("Failed to parse queries JSON", e);
          }
        }
        
        setAiReport(finalReport);
        
        // Fetch literature in background
        if (queries.length > 0) {
          setIsFetchingLiterature(true);
          try {
            const replacements: VerifiedReplacement[] = [];
            for (const q of queries) {
              const papers = await fetchVerifiedLiterature(q.query);
              let justification = "";
              if (papers.length > 0) {
                // Assuming fetchOllamaJustification is imported from ollamaClient
                const { fetchOllamaJustification } = await import('../utils/ollamaClient');
                justification = await fetchOllamaJustification(q.review, papers);
              }
              replacements.push({
                review: q.review,
                query: q.query,
                papers,
                justification
              });
            }
            setVerifiedLiterature(replacements);
          } catch (e) {
            console.error("Failed fetching literature", e);
          } finally {
            setIsFetchingLiterature(false);
          }
        }
        
        // After the report is done, fetch the checklist JSON
        try {
          const rawUpdates = await fetchOllamaChecklist(
            getChecklistSystemPrompt(customGuideline),
            userPrompt
          );
          
          const mappedUpdates: Record<string, string> = {};
          for (const key in rawUpdates) {
            if (typeof rawUpdates[key] === 'boolean') {
              mappedUpdates[key] = rawUpdates[key] ? 'success' : 'error';
            } else {
              mappedUpdates[key] = rawUpdates[key];
            }
          }
          setChecklistUpdates(mappedUpdates);
        } catch (e) {
          console.error("Failed to parse final JSON checklist updates", e);
        }
      },
      (err) => {
        setIsAnalyzing(false);
        setAiReport(`**Error connecting to AI Backend:**\n${err.message}\n\nPlease ensure Ollama/Odysseus is running.`);
      }
    );
  };

  const handleCustomSave = (guideline: CustomGuideline) => {
    setCustomGuideline(guideline);
    setJournal(guideline.name);
  };

  const scrollToStage = (stageId: string) => {
    const el = document.getElementById(stageId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const renderContent = () => {
    if (modelReady === null) {
      return <div className="flex-center" style={{ height: '50vh' }}>Checking AI Engine status...</div>;
    }
    
    if (modelReady === false) {
      return <ModelManager modelName="llama3.1" onReady={() => setModelReady(true)} />;
    }

    if (!journal) {
      return (
        <div className="journal-selection-view">
          <JournalSelector onSelect={setJournal} />
        </div>
      );
    }
    
    if (journal === 'Custom Journal') {
      return (
        <CustomGuidelineBuilder 
          onSave={handleCustomSave} 
          onCancel={() => setJournal(null)} 
        />
      );
    }

    return (
      <div className="workspace-main-flow">
        {/* Pipeline Stage Navigator */}
        {manuscriptText && (
          <div className="pipeline-tracker glass-panel mb-4">
            <div className="pipeline-tracker-header flex-between">
              <div className="flex-center" style={{ gap: '0.75rem' }}>
                <span className="pipeline-pulse-dot" />
                <span className="pipeline-title font-medium text-sm">
                  Manuscript Audit & Integrity Pipeline
                </span>
                <span className="badge">{journal}</span>
              </div>
              <span className="pipeline-status-text text-xs text-muted">
                {isAnalyzing ? '● Running Pipeline Stages' : '✓ All Stages Evaluated'}
              </span>
            </div>

            <div className="pipeline-steps-grid">
              <button 
                className={`pipeline-step-tab ${aiThoughts ? 'active' : ''}`}
                onClick={() => scrollToStage('stage-reasoning')}
              >
                <span className="step-num">01</span>
                <div className="step-info">
                  <span className="step-name">Neural CoT</span>
                  <span className="step-sub">{isAnalyzing && !aiReport ? 'Reasoning...' : aiThoughts ? 'Complete' : 'Idle'}</span>
                </div>
              </button>

              <button 
                className={`pipeline-step-tab ${forensics ? 'active' : ''}`}
                onClick={() => scrollToStage('stage-forensics')}
              >
                <span className="step-num">02</span>
                <div className="step-info">
                  <span className="step-name">Forensic Shield</span>
                  <span className="step-sub">{forensics ? `${forensics.passedChecksCount}/5 Clean` : 'Idle'}</span>
                </div>
              </button>

              <button 
                className={`pipeline-step-tab ${aiReport ? 'active' : ''}`}
                onClick={() => scrollToStage('stage-report')}
              >
                <span className="step-num">03</span>
                <div className="step-info">
                  <span className="step-name">Audit Report</span>
                  <span className="step-sub">{aiReport ? 'Ready' : isAnalyzing ? 'Synthesizing...' : 'Idle'}</span>
                </div>
              </button>

              <button 
                className={`pipeline-step-tab ${verifiedLiterature?.length ? 'active' : ''}`}
                onClick={() => scrollToStage('stage-literature')}
              >
                <span className="step-num">04</span>
                <div className="step-info">
                  <span className="step-name">Primary Literature</span>
                  <span className="step-sub">{verifiedLiterature?.length ? `${verifiedLiterature.length} Verified` : isFetchingLiterature ? 'Querying...' : 'Pending'}</span>
                </div>
              </button>

              <button 
                className="pipeline-step-tab active"
                onClick={() => scrollToStage('stage-checklist')}
              >
                <span className="step-num">05</span>
                <div className="step-info">
                  <span className="step-name">Pre-Flight Checklist</span>
                  <span className="step-sub">Sign-Off Deck</span>
                </div>
              </button>
            </div>
          </div>
        )}

        <div className="split-view">
          <div className="left-panel">
            {!manuscriptText ? (
              <div className="glass-panel p-6">
                <ManuscriptUploader onUpload={handleUpload} />
              </div>
            ) : (
              <AnalysisReport 
                report={aiReport} 
                thoughts={aiThoughts} 
                isAnalyzing={isAnalyzing} 
                onReanalyze={() => handleUpload(manuscriptText)} 
                verifiedLiterature={verifiedLiterature}
                isFetchingLiterature={isFetchingLiterature}
                forensics={forensics}
                metrics={metrics}
              />
            )}
          </div>

          <div id="stage-checklist" className="right-panel sticky-sidebar">
            <div className="panel glass-panel">
              <div className="panel-header">
                <div className="flex-center" style={{ gap: '0.5rem' }}>
                  <span className="step-badge step-5">STEP 05</span>
                  <h3 style={{ fontSize: '1rem', margin: 0 }}>Pre-Flight Checklist</h3>
                </div>
                <span className="text-xs text-muted">Auto-verified</span>
              </div>
              <div className="panel-content">
                <RequirementChecklist 
                  journal={journal} 
                  aiUpdates={checklistUpdates} 
                  forensics={forensics}
                  metrics={metrics}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="workspace-container">
      <header className="workspace-header">
        <div className="flex-center" style={{ gap: '1rem' }}>
          <button className="btn btn-secondary icon-only" onClick={() => navigate('/')}>
            <ArrowLeft size={18} />
          </button>
          
          {isEditingTitle ? (
            <input 
              autoFocus
              type="text" 
              value={title} 
              onChange={(e) => setTitle(e.target.value)}
              onBlur={() => setIsEditingTitle(false)}
              onKeyDown={(e) => e.key === 'Enter' && setIsEditingTitle(false)}
              className="title-input"
              style={{ fontSize: '1.2rem', padding: '0.25rem 0.5rem', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', borderRadius: '4px' }}
            />
          ) : (
            <h2 
              onClick={() => setIsEditingTitle(true)}
              style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
              title="Click to edit"
            >
              {title}
              <Edit2 size={14} className="text-muted hover-accent" />
            </h2>
          )}
        </div>
        <div className="workspace-actions">
          <span className="text-xs text-muted" style={{ marginRight: '1rem', opacity: isSaving ? 1 : 0, transition: 'opacity 0.2s' }}>
            Saving...
          </span>
          <button className="btn btn-secondary" onClick={handleSave}><Save size={16} /> Save</button>
          <button className="btn btn-primary" onClick={handleExport} disabled={isExporting || !aiReport}>
            <Download size={16} /> {isExporting ? 'Exporting...' : 'Export to PDF'}
          </button>
        </div>
      </header>
      
      {renderContent()}

      {/* Hidden element for PDF Export generation */}
      <div style={{ position: 'absolute', top: '-9999px', left: '-9999px', opacity: 0, zIndex: -9999 }}>
        <ReportTemplate 
          ref={reportRef} 
          project={{ 
            id: projectId || 'new', 
            title, 
            journal, 
            manuscriptText, 
            aiReport, 
            checklistUpdates, 
            customGuideline, 
            updatedAt: Date.now(), 
            progress: 0 
          }} 
          forensics={forensics}
          metrics={metrics}
          verifiedLiterature={verifiedLiterature}
        />
      </div>
    </div>
  );
};

export default ProjectWorkspace;
