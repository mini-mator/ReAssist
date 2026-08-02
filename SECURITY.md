# Security & Privacy Policy

## 🔒 Privacy Architecture & Threat Model

ReAssist is engineered specifically for unpublished academic manuscripts, confidential pre-prints, and proprietary research datasets.

### Local-First Guarantee
* **Zero Cloud Inference**: All AI reasoning occurs 100% locally on the user's workstation using [Ollama](https://ollama.ai/). No manuscript text is transmitted to external generative AI endpoints (OpenAI, Anthropic, Google, etc.).
* **Zero Telemetry**: No tracking beacons, analytics scripts, or telemetry payloads exist in the codebase.
* **Public Database Grounding**: The only outbound network requests made are public, non-confidential REST queries to the [Europe PMC REST API](https://europepmc.org/) when verifying literature replacement citations.

## 🛡️ Reporting a Vulnerability

If you discover a security issue or privacy concern, please do not open a public GitHub issue. Instead, report it directly:
* **Contact**: [https://github.com/mini-mator](https://github.com/mini-mator)

We will respond promptly and coordinate a patch within 48 hours.
