import React, { useState } from 'react';
import { Download, AlertCircle, Server } from 'lucide-react';
import { pullModel, PullProgress } from '../utils/ollamaClient';
import './ModelManager.css';

interface ModelManagerProps {
  modelName: string;
  onReady: () => void;
}

const ModelManager: React.FC<ModelManagerProps> = ({ modelName, onReady }) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const [progress, setProgress] = useState<PullProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const handleDownload = () => {
    setIsDownloading(true);
    setError(null);
    
    pullModel(
      modelName,
      (prog) => setProgress(prog),
      () => {
        setIsDownloading(false);
        onReady(); // Model is ready, continue to workspace
      },
      (err) => {
        setIsDownloading(false);
        setError(err.message);
      }
    );
  };

  const getPercentage = () => {
    if (!progress || !progress.total || !progress.completed) return 0;
    return Math.round((progress.completed / progress.total) * 100);
  };

  return (
    <div className="model-manager-container flex-center">
      <div className="glass-panel model-manager-card">
        <div className="flex-center mb-4 text-accent">
          <Server size={48} />
        </div>
        <h2 className="text-center mb-2">Setup Required</h2>
        <p className="text-center text-muted mb-4">
          Ollama engine detected, but the highly-optimized <span className="font-bold text-white">{modelName}</span> model is missing.
        </p>

        {error && (
          <div className="alert alert-error mb-4">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {!isDownloading ? (
          <button className="btn btn-primary w-full flex-center" onClick={handleDownload} style={{ gap: '0.5rem' }}>
            <Download size={18} /> Download {modelName} (4.7 GB)
          </button>
        ) : (
          <div className="download-progress-container">
            <div className="flex-center mb-2" style={{ justifyContent: 'space-between', fontSize: '0.9rem' }}>
              <span>{progress?.status || 'Starting download...'}</span>
              <span>{getPercentage()}%</span>
            </div>
            <div className="progress-bar-bg">
              <div 
                className="progress-bar-fill" 
                style={{ width: `${getPercentage()}%` }}
              ></div>
            </div>
            {progress?.total && progress?.completed && (
              <div className="text-center text-xs text-muted mt-2">
                {(progress.completed / 1024 / 1024 / 1024).toFixed(2)} GB / {(progress.total / 1024 / 1024 / 1024).toFixed(2)} GB
              </div>
            )}
          </div>
        )}
        
        <div className="mt-4 text-center text-xs text-muted">
          ReAssist requires this model to securely process your manuscript data fully locally. No data leaves your machine.
        </div>
      </div>
    </div>
  );
};

export default ModelManager;
