<div align="center">

# 🔬 ReAssist
### Pre-Submission Academic Manuscript Forensic & Editorial Intelligence Staging Ground

[![React](https://img.shields.io/badge/React-18.3-61dafb?style=for-the-badge&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178c6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5.4-646cff?style=for-the-badge&logo=vite)](https://vitejs.dev/)
[![Ollama](https://img.shields.io/badge/Local_AI-Ollama-black?style=for-the-badge&logo=ollama)](https://ollama.ai/)
[![Europe PMC](https://img.shields.io/badge/Literature-Europe_PMC_API-007acc?style=for-the-badge)](https://europepmc.org/)
[![Zero-Hallucination](https://img.shields.io/badge/Forensics-Zero--Hallucination_AST-059669?style=for-the-badge)](https://github.com/mini-mator/ReAssist)

</div>

---

## 📌 Overview

**ReAssist** is a local-first, privacy-preserving academic pre-submission audit staging ground designed to eliminate desk-reject risks before manuscript submission to top-tier academic journals (*Nature*, *Science*, *Cell*, *Lancet*, *BBA*, IEEE, etc.).

Unlike conventional grammar checkers or purely generative LLM tools, ReAssist combines **5 Deterministic, Zero-Hallucination AST-Grade Forensic Engines** with **Local Neural Reasoning (Ollama CoT introspection)** and **Live Europe PMC Evidence Grounding** to deliver deep structural integrity checks, peer review simulations, and executive-grade PDF audit dossiers.

---

## 🚀 Key Features

### 1. 🛡️ Five Zero-Hallucination Deterministic Forensic Engines
Deterministic rule-based parsers that guarantee 100% mathematical accuracy without hallucination:
* **Figure & Table Monotonic Sequence Engine**: Detects out-of-order calls (`Figure 3` called before `Figure 1`), gap calls, orphan captions, and handles complex multi-figure range expansions (e.g., `Figures 1-3`, `Table S1`).
* **In-Text Citation ↔ Bibliography Sync Engine**: Multi-mode stateful reference parser handling Vancouver brackets `[1-5]`, parenthetical citations, and superscript numbers with bi-directional matching against the bibliography.
* **Statistical Sanity & Numeric Cohort Engine**: Validates sample size arithmetic, flags fractional patient counts (e.g., $17.4\%$ of $n=15$), and checks $p$-value boundary feasibility ($p \in [0, 1]$).
* **Pre-Clinical Claim Scope & Spin Guard**: Flags unjustified causal leaps (e.g., asserting *"curative efficacy in humans"* based purely on in vitro or murine models).
* **Double-Blind Anonymity Guarantee**: Detects accidental disclosures of institutional review boards (IRBs), specific grant numbers, author self-citations (`"as we showed in our earlier paper"`), and university lab affiliations.

### 2. 🤝 Dual-Agent Deliberative Co-Audit System
* **Dr. C. Vance (Deterministic Forensic Auditor)**: Focuses strictly on desk-reject hazards, citation mathematics, statistical boundary feasibility, and sequential anomalies.
* **Dr. E. Thorne (Academic Domain Specialist)**: Evaluates mechanistic clarity, translational novelty, methodology rigour, and target journal sweet-spot alignment.
* **Multi-Turn Deliberation Stream**: Turn 1 (Forensic Audit) ➔ Turn 2 (Domain Deliberation & Cross-Examination) ➔ Turn 3 (Definitive Executive Synthesis).
* **Live Agent Monitor**: Real-time turn-by-turn inspector showing token streaming, model selection, prompt inspection, and reasoning traces.

### 3. 🧠 Neural Reasoning & Chain-of-Thought Monitor (`<think>`)
* **Real-time Introspection**: Live terminal window streaming model thoughts (`<think>...</think>`), giving authors complete visibility into the AI's internal peer-review rationale.
* **Modular Multi-Window Architecture**: Independent scrollable monitor windows for reasoning traces, forensic dashboards, live literature replacements, and editorial findings.

### 4. 📚 Europe PMC Live Evidence Retrieval & Replacement
* When citations are disputed or flagged, ReAssist directly queries Europe PMC's REST API to retrieve peer-reviewed alternatives with DOIs, PMIDs, abstracts, and contextual justification.

### 5. 📄 Publication-Grade Forensic Audit PDF Dossier
* Generates high-density, print-ready pre-submission clearance certificates (`.pdf`) via `html2pdf.js`.
* Includes institutional masthead, dual-agent consensus seal, unique audit hashes (`REF: RA-2026-XXXX`), executive scorecard risk badges, forensic callouts, and formatted peer review notes.

---

## 🏗️ Project Architecture

```
ReAssist/
├── public/                     # Static assets
├── src/
│   ├── components/             # Modular React UI components
│   │   ├── AnalysisReport.tsx               # Multi-stage peer review report & CoT monitor
│   │   ├── ForensicAuditDashboard.tsx       # Real-time forensic issue inspection cards
│   │   ├── JournalSelector.tsx              # Journal guideline selector & custom rules
│   │   ├── ManuscriptUploader.tsx           # .docx/.txt parser and file ingestion
│   │   ├── ModelManager.tsx                 # Local Ollama model health & auto-pull
│   │   ├── MultiAgentDeliberationMonitor.tsx# Dual-agent deliberation stream monitor
│   │   ├── ReportTemplate.tsx               # Executive PDF clearance dossier template
│   │   ├── RequirementChecklist.tsx         # Journal compliance checklist
│   │   └── ThoughtStream.tsx                # Chain-of-thought terminal UI
│   ├── pages/
│   │   ├── Dashboard.tsx            # Project management overview
│   │   └── ProjectWorkspace.tsx     # Full pre-submission staging workspace
│   ├── utils/
│   │   ├── europePmcClient.ts       # Europe PMC REST API integration
│   │   ├── exportService.ts         # High-DPI PDF export engine
│   │   ├── manuscriptForensics.ts   # 5 Deterministic AST-grade forensic engines
│   │   ├── manuscriptParser.ts      # Structure, citation & metadata extractor
│   │   ├── multiAgentOrchestrator.ts# Dual-agent turn-based deliberation engine
│   │   ├── ollamaClient.ts          # Ollama local streaming client
│   │   ├── projectService.ts        # LocalStorage persistence layer
│   │   └── prompts.ts               # Custom editorial & audit prompt schemas
│   ├── App.tsx                 # Routing & global providers
│   ├── main.tsx                # Application entrypoint
│   └── index.css               # Global CSS design tokens
├── package.json                # Project dependencies & scripts
├── tsconfig.json               # TypeScript compiler configuration
└── vite.config.ts              # Vite bundler configuration
```

---

## ⚡ Getting Started

### Prerequisites
* **Node.js**: `v18.0.0` or higher
* **Ollama**: Installed and running locally (`http://localhost:11434`)
  * Recommended model: `ollama pull llama3.1` (or any compatible instruction-tuned model)

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/mini-mator/ReAssist.git
   cd ReAssist
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the local development server**:
   ```bash
   npm run dev
   ```

4. **Build for production**:
   ```bash
   npm run build
   ```

---

## 🔒 Privacy & Local-First Philosophy

All manuscript text, citations, and structural data remain **strictly on your local machine**:
* AI inferences run 100% locally through **Ollama**.
* Project state is persisted in your browser's **LocalStorage**.
* The only external network requests are public REST queries to **Europe PMC** when fetching peer-reviewed literature recommendations.

---

## 📜 License

This project is licensed under the [MIT License](LICENSE).
