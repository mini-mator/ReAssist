import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Download, Edit2, Users, Zap } from 'lucide-react';
import ManuscriptUploader from '../components/ManuscriptUploader';
import AnalysisReport from '../components/AnalysisReport';
import RequirementChecklist from '../components/RequirementChecklist';
import JournalSelector from '../components/JournalSelector';
import CustomGuidelineBuilder, { CustomGuideline } from '../components/CustomGuidelineBuilder';
import ModelManager from '../components/ModelManager';
import { parseManuscript, ParsedMetrics } from '../utils/manuscriptParser';
import { streamOllamaAnalysis, fetchOllamaChecklist, getInstalledModels, fetchOllamaJustification } from '../utils/ollamaClient';
import { getAuditSystemPrompt, getChecklistSystemPrompt } from '../utils/prompts';
import { 
  DeliberationMessage, 
  getForensicAuditorPrompt, 
  getDomainSpecialistPrompt, 
  getFinalSynthesisPrompt 
} from '../utils/multiAgentOrchestrator';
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
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [aiReport, setAiReport] = useState<string>('');
  const [aiThoughts, setAiThoughts] = useState<string>('');
  const [checklistUpdates, setChecklistUpdates] = useState<Record<string, string>>({});
  const [customGuideline, setCustomGuideline] = useState<CustomGuideline | null>(null);
  const [forensics, setForensics] = useState<ForensicAuditResult | null>(null);
  const [metrics, setMetrics] = useState<ParsedMetrics | null>(null);
  
  // Dual-Agent Deliberation State
  const [isMultiAgentMode, setIsMultiAgentMode] = useState<boolean>(true);
  const [forensicModel, setForensicModel] = useState<string>('llama3.2:1b');
  const [domainModel, setDomainModel] = useState<string>('llama3.2:3b');
  const [deliberationMessages, setDeliberationMessages] = useState<DeliberationMessage[]>([]);
  const [activeTurn, setActiveTurn] = useState<number>(0);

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
      const models = await getInstalledModels();
      const hasAnyModel = models.length > 0;
      setModelReady(hasAnyModel);

      const modelNames = models.map(m => m.name.replace(':latest', ''));
      if (modelNames.includes('llama3.2:1b')) {
        setForensicModel('llama3.2:1b');
      } else if (modelNames.includes('llama3.1')) {
        setForensicModel('llama3.1');
      } else if (modelNames.length > 0) {
        setForensicModel(modelNames[0]);
      }

      if (modelNames.includes('llama3.2:3b')) {
        setDomainModel('llama3.2:3b');
      } else if (modelNames.includes('llama3.1')) {
        setDomainModel('llama3.1');
      } else if (modelNames.length > 0) {
        setDomainModel(modelNames[0]);
      }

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
    if (!journal && !manuscriptText && title === 'Untitled Project') return;
    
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

  /**
   * Run the Dual-Agent Deliberation pipeline
   */
  const runMultiAgentPipeline = async (
    text: string, 
    parsedMetrics: ParsedMetrics, 
    forensicAudit: ForensicAuditResult
  ) => {
    setIsAnalyzing(true);
    setAiReport('');
    setAiThoughts('');
    setChecklistUpdates({});
    setVerifiedLiterature([]);
    setDeliberationMessages([]);
    setActiveTurn(1);

    const parseThinkAndContent = (chunk: string) => {
      const startIdx = chunk.indexOf('<think>');
      const endIdx = chunk.indexOf('</think>');
      if (startIdx !== -1 && endIdx !== -1) {
        return {
          thoughts: chunk.substring(startIdx + 7, endIdx).trim(),
          content: chunk.substring(endIdx + 8).trim()
        };
      } else if (startIdx !== -1) {
        return {
          thoughts: chunk.substring(startIdx + 7).trim(),
          content: ''
        };
      }
      return { thoughts: '', content: chunk };
    };

    try {
      // ----------------------------------------------------
      // TURN 1: Dr. C. Vance (Forensic Integrity Auditor)
      // ----------------------------------------------------
      const turn1Prompt = getForensicAuditorPrompt(text, parsedMetrics, forensicAudit, customGuideline);
      
      const turn1Msg: DeliberationMessage = {
        id: 'turn-1',
        agentId: 'forensic',
        agentName: 'Dr. C. Vance',
        agentRole: 'Forensic Integrity Auditor',
        turn: 1,
        turnTitle: 'Turn 1: Forensic Structural & Citation Audit',
        content: '',
        thoughts: '',
        status: 'streaming',
        timestamp: new Date().toLocaleTimeString()
      };
      setDeliberationMessages([turn1Msg]);

      let turn1FullOutput = "";

      await new Promise<void>((resolve, reject) => {
        streamOllamaAnalysis(
          turn1Prompt.systemPrompt,
          turn1Prompt.userPrompt,
          (chunk) => {
            turn1FullOutput = chunk;
            const parsed = parseThinkAndContent(chunk);
            setDeliberationMessages([{
              ...turn1Msg,
              content: parsed.content || (parsed.thoughts ? '*Conducting forensic inspection...*' : ''),
              thoughts: parsed.thoughts,
              status: 'streaming'
            }]);
          },
          (fullText) => {
            turn1FullOutput = fullText;
            const parsed = parseThinkAndContent(fullText);
            setDeliberationMessages([{
              ...turn1Msg,
              content: parsed.content || fullText,
              thoughts: parsed.thoughts,
              status: 'completed'
            }]);
            resolve();
          },
          (err) => reject(err),
          forensicModel
        );
      });

      // ----------------------------------------------------
      // TURN 2: Dr. E. Thorne (Scientific Domain Specialist)
      // ----------------------------------------------------
      setActiveTurn(2);
      const turn2Prompt = getDomainSpecialistPrompt(text, turn1FullOutput, customGuideline);

      const turn2Msg: DeliberationMessage = {
        id: 'turn-2',
        agentId: 'domain',
        agentName: 'Dr. E. Thorne',
        agentRole: 'Scientific Domain Specialist & Synthesizer',
        turn: 2,
        turnTitle: 'Turn 2: Domain Critique & Empirical Strategy',
        content: '',
        thoughts: '',
        status: 'streaming',
        timestamp: new Date().toLocaleTimeString()
      };
      
      setDeliberationMessages(prev => [...prev, turn2Msg]);
      let turn2FullOutput = "";

      await new Promise<void>((resolve, reject) => {
        streamOllamaAnalysis(
          turn2Prompt.systemPrompt,
          turn2Prompt.userPrompt,
          (chunk) => {
            turn2FullOutput = chunk;
            const parsed = parseThinkAndContent(chunk);
            setDeliberationMessages(prev => prev.map(m => m.id === 'turn-2' ? {
              ...m,
              content: parsed.content || (parsed.thoughts ? '*Evaluating domain significance and replacement queries...*' : ''),
              thoughts: parsed.thoughts,
              status: 'streaming'
            } : m));
          },
          (fullText) => {
            turn2FullOutput = fullText;
            const parsed = parseThinkAndContent(fullText);
            setDeliberationMessages(prev => prev.map(m => m.id === 'turn-2' ? {
              ...m,
              content: parsed.content || fullText,
              thoughts: parsed.thoughts,
              status: 'completed'
            } : m));
            resolve();
          },
          (err) => reject(err),
          domainModel
        );
      });

      // ----------------------------------------------------
      // TURN 3: Final Synthesis & Executive Report Compilation
      // ----------------------------------------------------
      setActiveTurn(3);
      const turn3Prompt = getFinalSynthesisPrompt(turn1FullOutput, turn2FullOutput, text, parsedMetrics, customGuideline);

      const turn3Msg: DeliberationMessage = {
        id: 'turn-3',
        agentId: 'domain',
        agentName: 'ReAssist Synthesis Engine',
        agentRole: 'Executive Synthesis & Final Report',
        turn: 3,
        turnTitle: 'Turn 3: Definitive Audit Report Finalization',
        content: '',
        thoughts: '',
        status: 'streaming',
        timestamp: new Date().toLocaleTimeString()
      };

      setDeliberationMessages(prev => [...prev, turn3Msg]);
      let finalReportOutput = "";

      await new Promise<void>((resolve, reject) => {
        streamOllamaAnalysis(
          turn3Prompt.systemPrompt,
          turn3Prompt.userPrompt,
          (chunk) => {
            finalReportOutput = chunk;
            const parsed = parseThinkAndContent(chunk);
            setDeliberationMessages(prev => prev.map(m => m.id === 'turn-3' ? {
              ...m,
              content: parsed.content || (parsed.thoughts ? '*Compiling final pre-submission audit report...*' : ''),
              thoughts: parsed.thoughts,
              status: 'streaming'
            } : m));
            if (parsed.content) {
              setAiReport(parsed.content);
            }
          },
          (fullText) => {
            finalReportOutput = fullText;
            const parsed = parseThinkAndContent(fullText);
            setDeliberationMessages(prev => prev.map(m => m.id === 'turn-3' ? {
              ...m,
              content: parsed.content || fullText,
              thoughts: parsed.thoughts,
              status: 'completed'
            } : m));
            resolve();
          },
          (err) => reject(err),
          domainModel
        );
      });

      // Finalize report & parse queries
      let finalReport = finalReportOutput;
      const parsedFinal = parseThinkAndContent(finalReportOutput);
      if (parsedFinal.content) {
        finalReport = parsedFinal.content;
      }

      const jsonMatch = finalReport.match(/```json\s*([\s\S]*?)```/);
      let queries: {review: string, query: string}[] = [];
      if (jsonMatch) {
        try {
          const parsed = JSON.parse(jsonMatch[1]);
          if (parsed.queries && Array.isArray(parsed.queries)) {
            queries = parsed.queries;
            finalReport = finalReport.replace(/```json\s*([\s\S]*?)```/, '').trim();
          }
        } catch (e) {
          console.error("Failed to parse queries JSON", e);
        }
      }
      setAiReport(finalReport);
      setActiveTurn(4);
      setIsAnalyzing(false);

      // Fetch literature verification
      if (queries.length > 0) {
        setIsFetchingLiterature(true);
        try {
          const replacements: VerifiedReplacement[] = [];
          for (const q of queries) {
            const papers = await fetchVerifiedLiterature(q.query, q.review);
            let justification = "";
            if (papers.length > 0) {
              justification = await fetchOllamaJustification(q.review, papers, domainModel);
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

      // Fetch Checklist Updates
      try {
        const userPrompt = `CITATION METRICS: Total Citations: ${parsedMetrics.totalCitations}, Unique References: ${parsedMetrics.uniqueReferences}\n\nMANUSCRIPT TEXT:\n${text}`;
        const rawUpdates = await fetchOllamaChecklist(
          getChecklistSystemPrompt(customGuideline),
          userPrompt,
          forensicModel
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

    } catch (err: any) {
      setIsAnalyzing(false);
      setAiReport(`**Error connecting to AI Backend:**\n${err.message}\n\nPlease ensure Ollama is running and models are accessible.`);
    }
  };

  /**
   * Main Upload handler
   */
  const handleUpload = async (text: string) => {
    setManuscriptText(text);
    const forensicAudit = runManuscriptForensicAudit(text);
    setForensics(forensicAudit);
    
    if (title === 'Untitled Project') {
      const words = text.split(' ').slice(0, 5).join(' ');
      setTitle(words + '...');
    }

    const parsedMetrics = parseManuscript(text);
    setMetrics(parsedMetrics);

    if (isMultiAgentMode) {
      await runMultiAgentPipeline(text, parsedMetrics, forensicAudit);
    } else {
      // Single-Model Fast Mode fallback
      setIsAnalyzing(true);
      setAiReport('');
      setAiThoughts('');
      setChecklistUpdates({});
      setVerifiedLiterature([]);
      
      const userPrompt = `
**CITATION METRICS:**
- Total Citations: ${parsedMetrics.totalCitations}
- Unique References: ${parsedMetrics.uniqueReferences}
- Top 5 Cited: ${parsedMetrics.topReferences.map(r => `${r.id} (${r.count} times)`).join(', ')}

**MANUSCRIPT TEXT:**
${text}
`;

      await streamOllamaAnalysis(
        getAuditSystemPrompt(customGuideline),
        userPrompt,
        (chunk) => {
          const startIdx = chunk.indexOf('<think>');
          const endIdx = chunk.indexOf('</think>');
          if (startIdx !== -1 && endIdx !== -1) {
            setAiThoughts(chunk.substring(startIdx + 7, endIdx).trim());
            setAiReport(chunk.substring(endIdx + 8).trim());
          } else if (startIdx !== -1) {
            setAiThoughts(chunk.substring(startIdx + 7).trim());
            setAiReport('');
          } else {
            setAiReport(chunk);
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

          const jsonMatch = finalReport.match(/```json\s*([\s\S]*?)```/);
          if (jsonMatch) {
            finalReport = finalReport.replace(/```json\s*([\s\S]*?)```/, '').trim();
          }
          setAiReport(finalReport);
        },
        (err) => {
          setIsAnalyzing(false);
          setAiReport(`**Error connecting to AI Backend:**\n${err.message}`);
        },
        domainModel
      );
    }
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
                deliberationMessages={deliberationMessages}
                activeTurn={activeTurn}
                forensicModel={forensicModel}
                domainModel={domainModel}
                onForensicModelChange={setForensicModel}
                onDomainModelChange={setDomainModel}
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
          <button 
            className={`btn ${isMultiAgentMode ? 'btn-secondary' : 'btn-ghost'}`}
            onClick={() => setIsMultiAgentMode(!isMultiAgentMode)}
            title={isMultiAgentMode ? "Dual-Agent Deliberation Mode (Active)" : "Single-Model Fast Mode"}
            style={{ fontSize: '0.8rem', gap: '0.4rem', border: isMultiAgentMode ? '1px solid #00E5FF' : undefined }}
          >
            {isMultiAgentMode ? <Users size={15} className="text-accent" /> : <Zap size={15} />}
            {isMultiAgentMode ? 'Dual-Agent Co-Audit' : 'Fast Mode'}
          </button>

          <span className="text-xs text-muted" style={{ marginRight: '0.5rem', opacity: isSaving ? 1 : 0, transition: 'opacity 0.2s' }}>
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
      <div style={{ position: 'fixed', top: 0, left: '-9999px', width: '740px', zIndex: -9999, pointerEvents: 'none', background: '#ffffff' }}>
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
