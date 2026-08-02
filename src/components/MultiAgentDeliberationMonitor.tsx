import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Microscope, 
  Terminal, 
  ChevronDown, 
  ChevronUp, 
  Copy, 
  Check, 
  Cpu, 
  Settings2, 
  MessageSquare
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { 
  DeliberationMessage, 
  RECOMMENDED_SMALL_MODELS 
} from '../utils/multiAgentOrchestrator';
import { getInstalledModels, InstalledModel } from '../utils/ollamaClient';
import './MultiAgentDeliberationMonitor.css';

interface MultiAgentDeliberationMonitorProps {
  messages: DeliberationMessage[];
  activeTurn: number; // 0 = idle, 1 = turn 1, 2 = turn 2, 3 = turn 3, 4 = complete
  isDeliberating: boolean;
  forensicModel: string;
  domainModel: string;
  onForensicModelChange: (model: string) => void;
  onDomainModelChange: (model: string) => void;
}

export const MultiAgentDeliberationMonitor: React.FC<MultiAgentDeliberationMonitorProps> = ({
  messages,
  activeTurn,
  isDeliberating,
  forensicModel,
  domainModel,
  onForensicModelChange,
  onDomainModelChange,
}) => {
  const [expandedThoughts, setExpandedThoughts] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showConfig, setShowConfig] = useState<boolean>(false);
  const [installedModels, setInstalledModels] = useState<InstalledModel[]>([]);

  useEffect(() => {
    getInstalledModels().then(setInstalledModels).catch(() => {});
  }, []);

  const toggleThoughts = (id: string) => {
    setExpandedThoughts(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const turns = [
    { num: 1, title: "1. Forensic Integrity Audit", agent: "Dr. C. Vance" },
    { num: 2, title: "2. Scientific Deliberation", agent: "Dr. E. Thorne" },
    { num: 3, title: "3. Executive Finalization", agent: "ReAssist Engine" }
  ];

  // Combine recommended and installed models for selection
  const modelOptions = Array.from(
    new Set([
      ...installedModels.map(m => m.name.replace(':latest', '')),
      ...RECOMMENDED_SMALL_MODELS.map(m => m.id)
    ])
  );

  return (
    <div className="multi-agent-monitor">
      {/* 1. MONITOR HEADER */}
      <div className="monitor-header">
        <div className="monitor-title-group">
          <span className="monitor-badge">DUAL-AGENT AI CO-AUDIT</span>
          <h4 className="monitor-title">
            <MessageSquare size={18} className="text-accent" />
            Live Multi-Agent Deliberation & Finalization
          </h4>
        </div>

        <div className="agents-roster">
          {/* Agent 1 Pill */}
          <div className={`agent-pill forensic ${activeTurn === 1 ? 'active' : ''}`}>
            <div className="agent-avatar-mini" style={{ background: 'rgba(0, 229, 255, 0.2)', color: '#00E5FF' }}>
              <ShieldCheck size={14} />
            </div>
            <span><strong>Dr. Vance</strong> (Auditor)</span>
            <span className="model-tag">{forensicModel}</span>
          </div>

          {/* Agent 2 Pill */}
          <div className={`agent-pill domain ${activeTurn === 2 || activeTurn === 3 ? 'active' : ''}`}>
            <div className="agent-avatar-mini" style={{ background: 'rgba(138, 43, 226, 0.2)', color: '#8A2BE2' }}>
              <Microscope size={14} />
            </div>
            <span><strong>Dr. Thorne</strong> (Domain)</span>
            <span className="model-tag">{domainModel}</span>
          </div>

          <button 
            className="btn-icon-subtle"
            onClick={() => setShowConfig(!showConfig)}
            title="Configure AI Models"
          >
            <Settings2 size={16} />
          </button>
        </div>
      </div>

      {/* 2. OPTIONAL MODEL CONFIG DRAWER */}
      {showConfig && (
        <div className="model-config-drawer">
          <div className="model-select-group">
            <label className="text-xs text-muted flex-center" style={{ gap: '0.35rem' }}>
              <ShieldCheck size={14} style={{ color: '#00E5FF' }} />
              Forensic Auditor Model:
            </label>
            <select 
              className="model-select-dropdown"
              value={forensicModel}
              onChange={(e) => onForensicModelChange(e.target.value)}
            >
              {modelOptions.map(m => (
                <option key={`forensic-${m}`} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <div className="model-select-group">
            <label className="text-xs text-muted flex-center" style={{ gap: '0.35rem' }}>
              <Microscope size={14} style={{ color: '#8A2BE2' }} />
              Domain Specialist Model:
            </label>
            <select 
              className="model-select-dropdown"
              value={domainModel}
              onChange={(e) => onDomainModelChange(e.target.value)}
            >
              {modelOptions.map(m => (
                <option key={`domain-${m}`} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <div className="text-xs text-muted">
            Tip: Use small models (e.g. <code>llama3.2:1b</code> / <code>3b</code>) for ultra-fast local reasoning.
          </div>
        </div>
      )}

      {/* 3. DELIBERATION TIMELINE */}
      <div className="deliberation-timeline">
        {turns.map(t => {
          const isActive = activeTurn === t.num;
          const isCompleted = activeTurn > t.num || (!isDeliberating && messages.some(m => m.turn === t.num));
          return (
            <div 
              key={t.num} 
              className={`timeline-step ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''}`}
            >
              <div className="step-num-bubble">
                {isCompleted ? <Check size={11} /> : t.num}
              </div>
              <span>{t.title}</span>
            </div>
          );
        })}
      </div>

      {/* 4. LIVE DELIBERATION STREAM */}
      <div className="deliberation-stream">
        {messages.length === 0 && isDeliberating && (
          <div className="text-center text-muted p-4 text-sm flex-center" style={{ gap: '0.5rem' }}>
            <Cpu size={16} className="text-accent animate-spin" />
            Initializing dual-agent neural deliberation protocol...
          </div>
        )}

        {messages.map((msg) => {
          const isForensic = msg.agentId === 'forensic';
          const isExpanded = expandedThoughts[msg.id] ?? (msg.status === 'streaming');

          return (
            <div 
              key={msg.id} 
              className={`deliberation-card ${isForensic ? 'forensic' : 'domain'}`}
            >
              {/* Card Header */}
              <div className="card-header">
                <div className="agent-info">
                  <div 
                    className="agent-avatar-lg"
                    style={{
                      background: isForensic ? 'rgba(0, 229, 255, 0.15)' : 'rgba(138, 43, 226, 0.15)',
                      color: isForensic ? '#00E5FF' : '#8A2BE2',
                      border: `1px solid ${isForensic ? 'rgba(0, 229, 255, 0.3)' : 'rgba(138, 43, 226, 0.3)'}`
                    }}
                  >
                    {isForensic ? <ShieldCheck size={18} /> : <Microscope size={18} />}
                  </div>
                  <div className="agent-name-role">
                    <h5>{msg.agentName}</h5>
                    <span>{msg.agentRole}</span>
                  </div>
                </div>

                <div className="flex-center" style={{ gap: '0.5rem' }}>
                  <span className="turn-pill">{msg.turnTitle}</span>
                  <button 
                    className="btn-icon-subtle"
                    onClick={() => handleCopy(msg.id, msg.content)}
                    title="Copy response"
                  >
                    {copiedId === msg.id ? <Check size={13} className="text-success" /> : <Copy size={13} />}
                  </button>
                </div>
              </div>

              {/* Internal Thoughts Accordion */}
              {msg.thoughts && (
                <div className="agent-thoughts-accordion">
                  <button 
                    className="thoughts-toggle-btn"
                    onClick={() => toggleThoughts(msg.id)}
                  >
                    <span className="flex-center" style={{ gap: '0.4rem' }}>
                      <Terminal size={12} className="text-accent" />
                      Neural Chain-of-Thought
                    </span>
                    {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>
                  {isExpanded && (
                    <div className="thoughts-body">
                      {msg.thoughts}
                    </div>
                  )}
                </div>
              )}

              {/* Message Markdown Content */}
              <div className="message-content">
                <ReactMarkdown>{msg.content}</ReactMarkdown>
                {msg.status === 'streaming' && <span className="streaming-cursor" />}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MultiAgentDeliberationMonitor;
