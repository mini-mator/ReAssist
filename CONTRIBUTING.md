# Contributing to ReAssist

Thank you for your interest in contributing to **ReAssist**! We welcome contributions to our deterministic forensic engines, dual-agent orchestration pipelines, and academic user interfaces.

## 🛠️ Development Setup

1. **Prerequisites**:
   * Node.js `v18.0.0` or later
   * Ollama running locally (`http://localhost:11434`)

2. **Clone and Install**:
   ```bash
   git clone https://github.com/mini-mator/ReAssist.git
   cd ReAssist
   npm install
   ```

3. **Start Development Server**:
   ```bash
   npm run dev
   ```

4. **Verify TypeScript & Production Build**:
   ```bash
   npm run build
   ```

## 📐 Coding Guidelines

* **Zero-Hallucination Determinism**: Any engine categorizing desk-reject hazards (figure sequencing, citation counting, statistical boundaries) **MUST** be deterministic TypeScript / AST logic. Generative AI is reserved for qualitative domain review and synthesis.
* **Strict Typing**: Avoid `any` types wherever possible. Maintain strict interfaces matching `manuscriptForensics.ts` and `manuscriptParser.ts`.
* **Privacy First**: Never introduce external cloud API dependencies that transmit raw manuscript content.
