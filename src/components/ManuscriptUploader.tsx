import React, { useState } from 'react';
import { UploadCloud, FileType, CheckCircle, Loader } from 'lucide-react';
// @ts-ignore
import * as mammoth from 'mammoth';
import './ManuscriptUploader.css';

interface ManuscriptUploaderProps {
  onUpload: (text: string) => void;
}

const ManuscriptUploader: React.FC<ManuscriptUploaderProps> = ({ onUpload }) => {
  const [textMode, setTextMode] = useState(false);
  const [pastedText, setPastedText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const processFile = async (file: File) => {
    setIsProcessing(true);
    try {
      if (file.name.endsWith('.docx')) {
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.extractRawText({ arrayBuffer });
        onUpload(result.value);
      } else if (file.name.endsWith('.txt')) {
        const text = await file.text();
        onUpload(text);
      } else {
        alert("For now, ReAssist natively supports .docx and .txt files. Please use the Paste Text option for other formats.");
      }
    } catch (err) {
      console.error(err);
      alert("Error reading file. Please try pasting the text instead.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  const handleSubmitText = () => {
    if (pastedText.trim().length > 10) {
      onUpload(pastedText);
    }
  };

  return (
    <div className="uploader-container">
      {!textMode ? (
        <>
          <div 
            className="dropzone"
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            style={{ position: 'relative' }}
          >
            {isProcessing && (
              <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', borderRadius: 'inherit', zIndex: 10 }}>
                <Loader className="spin text-accent" size={40} style={{ marginBottom: '1rem' }} />
                <p>Extracting text from document...</p>
              </div>
            )}
            <div className="upload-icon-wrapper">
              <UploadCloud size={40} className="text-accent" />
            </div>
            <h3>Drag & Drop Manuscript</h3>
            <p className="text-muted text-sm mt-2">Supports .docx and .txt natively</p>
            
            <div className="divider">
              <span>OR</span>
            </div>
            
            <button className="btn btn-primary" onClick={() => document.getElementById('file-upload')?.click()} disabled={isProcessing}>
              Browse Files
            </button>
            <input type="file" id="file-upload" hidden accept=".docx,.txt" onChange={handleFileChange} />
          </div>
          
          <div className="text-center mt-4">
            <button className="btn btn-secondary" onClick={() => setTextMode(true)} disabled={isProcessing}>
              <FileType size={16} /> Paste Text Instead
            </button>
          </div>
        </>
      ) : (
        <div className="paste-zone">
          <textarea 
            placeholder="Paste your abstract, introduction, or full manuscript text here for AI verification..."
            value={pastedText}
            onChange={(e) => setPastedText(e.target.value)}
          ></textarea>
          <div className="flex-between mt-3">
            <button className="btn btn-secondary" onClick={() => setTextMode(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSubmitText} disabled={pastedText.trim().length < 10}>
              <CheckCircle size={16} /> Run Analysis
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManuscriptUploader;
