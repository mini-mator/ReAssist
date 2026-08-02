import React, { useState } from 'react';
import { 
  UploadCloud, 
  FileType, 
  CheckCircle, 
  Loader, 
  FileText, 
  Sparkles,
  ArrowRight
} from 'lucide-react';
// @ts-ignore
import * as mammoth from 'mammoth';
import './ManuscriptUploader.css';

interface ManuscriptUploaderProps {
  onUpload: (text: string) => void;
}

const SAMPLE_TEMPLATES = [
  {
    name: 'Biomedical / Extracellular Vesicles (Wound Healing)',
    text: `Extracellular vesicles derived from probiotic bacteria modulate inflammatory cascades and accelerate wound healing in diabetic ulcer models.

Abstract
Diabetic foot ulcers (DFUs) represent a severe clinical complication associated with impaired angiogenesis and chronic persistent inflammation. Recent investigations highlight the therapeutic efficacy of bacterial extracellular vesicles (BEVs) isolated from commensal probiotic strains. In this investigation, we evaluated the paracrine modulation of macrophage polarization (M1 to M2 phenotype) using topically administered BEVs (n = 48 murine subjects). Wound closure rates increased significantly (78.4% vs 42.1%, p < 0.001) with marked upregulation of VEGF and downregulation of TNF-alpha (Fig. 1). However, primary mechanistic validations remain critical before clinical translation.

1. Introduction
Chronic non-healing wounds afflict over 6.5 million patients worldwide. The pathophysiology of diabetic ulcers is characterized by elevated matrix metalloproteinases and impaired microvascular perfusion. Extracellular vesicles derived from probiotics exhibit unique anti-inflammatory properties (Fig. 1). Earlier review papers [1, 2] summarized these general concepts, but systematic empirical quantification of cytokine shifts remains imperative.

2. Materials and Methods
Probiotic strains were cultured under strict anaerobic conditions at 37°C. Vesicles were harvested via sequential ultracentrifugation and characterized using nanoparticle tracking analysis (mean diameter: 124 ± 14 nm) and transmission electron microscopy. High-resolution images were verified at 300+ DPI.

3. Results
Treatment with BEVs significantly accelerated re-epithelialization by day 14. Histological analysis demonstrated enhanced collagen deposition and neovascularization (Fig. 2). Statistical comparisons were conducted via two-way ANOVA with Tukey post-hoc tests.

4. Declarations
Data Availability: All raw quantification matrices are deposited in the BioStudies repository under accession S-BSST941.
Conflict of Interest: The authors declare no competing financial or non-financial interests.

References
[1] Smith, A. B., Johnson, C. D., & Williams, E. F. (2023). Bacterial extracellular vesicles derived from probiotics as a novel therapeutic approach for diabetic foot ulcers. Journal of Wound Care, 32(4), 210-225. https://doi.org/10.12968/jowc.2023.32.4.210
[2] Taylor, M. R., & Anderson, P. K. (2022). Extracellular vesicles from probiotics modulate wound healing and inflammation in diabetic foot ulcers. Frontiers in Endocrinology, 13, 892104. https://doi.org/10.3389/fendo.2022.892104`
  },
  {
    name: 'AI / Transformer Genomics (Pre-Clinical Discovery)',
    text: `Cross-Attention Hierarchical Transformers for Variant Pathogenicity and Protein-Ligand Affinity Prediction.

Abstract
Deep learning models for molecular interaction prediction often fail to generalize across out-of-distribution kinase scaffolds. We introduce CrossGraph-Net, a hybrid geometric transformer that incorporates stereochemical constraints and residue contact maps. Evaluated across the PDBbind benchmark (n = 1200 complexes), our architecture achieves a Pearson correlation of 0.892 with sub-nanomolar affinity accuracy (p = 0.0004).

1. Introduction
Structure-based drug design requires robust representations of spatial co-occurrences between ligand pharmacophores and binding pocket residues (Fig. 1). Previous review articles [1] synthesized generic deep learning paradigms, but lack rigorous residue-level ablation.

2. Data and Code Availability
Source code, trained weights, and benchmark splits are freely available on GitHub under Apache 2.0 license.

References
[1] Zhang, L., et al. (2023). Machine learning applications in computational drug discovery and structural biology. Nature Reviews Chemistry, 7(2), 112-130.`
  }
];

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
            className="dropzone glass-panel"
            onDragOver={handleDragOver}
            onDrop={handleDrop}
          >
            {isProcessing && (
              <div className="processing-overlay">
                <Loader className="spin text-cyan" size={44} />
                <p className="processing-text font-medium mt-3">Extracting AST tokens & text from document...</p>
              </div>
            )}

            <div className="upload-icon-wrapper">
              <UploadCloud size={44} className="text-cyan" />
            </div>

            <h3 className="upload-title">Ingest Manuscript for Forensic Staging</h3>
            <p className="upload-subtitle text-muted text-sm mt-1">
              Drag and drop your manuscript document. Evaluates Word counts, AST citations, Figure callouts, and Claims.
            </p>

            <div className="format-badges-row">
              <span className="format-badge">.DOCX Supported</span>
              <span className="format-badge">.TXT Supported</span>
              <span className="format-badge">Zero Cloud Uploads (100% Local)</span>
            </div>
            
            <div className="divider">
              <span>OR CHOOSE A SOURCE</span>
            </div>
            
            <div className="upload-actions-row">
              <button 
                className="btn btn-primary" 
                onClick={() => document.getElementById('file-upload')?.click()} 
                disabled={isProcessing}
              >
                <FileText size={16} /> Browse Local File
              </button>
              <button 
                className="btn btn-secondary" 
                onClick={() => setTextMode(true)} 
                disabled={isProcessing}
              >
                <FileType size={16} /> Paste Raw Text
              </button>
            </div>
            
            <input type="file" id="file-upload" hidden accept=".docx,.txt" onChange={handleFileChange} />
          </div>

          {/* Quick Demo Samples */}
          <div className="demo-samples-section glass-panel mt-4">
            <div className="flex-center mb-3" style={{ justifyContent: 'flex-start', gap: '0.5rem' }}>
              <Sparkles size={16} className="text-cyan" />
              <span className="text-sm font-bold text-secondary">Or Load Benchmark Demo Manuscript</span>
            </div>
            <div className="samples-grid">
              {SAMPLE_TEMPLATES.map((sample, idx) => (
                <div key={idx} className="sample-card" onClick={() => onUpload(sample.text)}>
                  <div className="sample-info">
                    <h4 className="sample-title">{sample.name}</h4>
                    <p className="sample-snippet text-xs text-muted">
                      Pre-loaded with figure callouts, references, declarations, and statistics for instant zero-hallucination audit.
                    </p>
                  </div>
                  <div className="sample-arrow">
                    <ArrowRight size={14} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div className="paste-zone glass-panel">
          <div className="paste-zone-header flex-between mb-3">
            <div className="flex-center" style={{ gap: '0.6rem' }}>
              <FileType size={18} className="text-cyan" />
              <h4 className="paste-title">Direct Manuscript Text Ingestion</h4>
            </div>
            <span className="text-xs text-muted font-mono">
              {pastedText.trim().split(/\s+/).filter(Boolean).length} Words Detected
            </span>
          </div>

          <textarea 
            placeholder="Paste your title, abstract, introduction, figures, and reference list here for deterministic forensic inspection..."
            value={pastedText}
            onChange={(e) => setPastedText(e.target.value)}
            className="paste-textarea"
          ></textarea>

          <div className="flex-between mt-3">
            <button className="btn btn-secondary" onClick={() => setTextMode(false)}>
              Back to File Upload
            </button>
            <button 
              className="btn btn-primary" 
              onClick={handleSubmitText} 
              disabled={pastedText.trim().length < 10}
            >
              <CheckCircle size={16} /> Run Full Forensic Audit
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManuscriptUploader;
