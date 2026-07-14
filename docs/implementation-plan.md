# Implementation Plan: App Review Pulse Generator

This document provides a phase-wise implementation plan for building the App Review Pulse Generator, based on the requirements defined in the `problemStatement.md` and the design from `architecture.md`.

## Phase 1: Project Setup & Core Structure
**Goal:** Initialize the environment and establish the structural foundation of the application.
*   **Tasks:**
    *   Set up a new project repository (e.g., Node.js or Python).
    *   Install core dependencies (e.g., standard libraries for CSV/JSON parsing, LLM SDK, MCP client libraries).
    *   Create the basic folder structure (`src/ingestion`, `src/sanitization`, `src/llm`, `src/mcp`, `docs/`).
    *   Set up environment variables for configuration (e.g., LLM API keys, file paths).

## Phase 2: Data Ingestion & PII Sanitization
**Goal:** Safely load review exports and ensure privacy compliance.
*   **Tasks:**
    *   **Ingestion:** Build functions to parse CSV/JSON exports from App Store and Play Store.
    *   **Filtering:** Filter out reviews that:
        *   Are older than 8-12 weeks.
        *   Contain fewer than 8 words.
        *   Contain any emojis.
        *   Are written in Hindi (detecting Devanagari script).
    *   **Sanitization:** Implement a redaction layer (using regex or a local NLP library) to strip usernames, emails, device IDs, and other PII from the review text before it reaches the LLM.
*   **Validation:** Write unit tests to verify that PII is successfully scrubbed from mock reviews.

## Phase 3: LLM Theming Engine
**Goal:** Leverage an LLM to analyze the sanitized reviews, extract themes, quotes, and generate actionable ideas.
*   **Tasks:**
    *   **Prompt Engineering:** Design an LLM prompt that takes the sanitized reviews as input and enforces the strict output constraints:
        *   Identify up to 5 themes.
        *   Select the top 3 themes.
        *   Extract exactly 3 verbatim user quotes.
        *   Generate exactly 3 actionable ideas based on the themes.
    *   **Integration:** Connect to the **Groq LLM** to run the analysis. Groq is chosen for its fast inference capabilities.
    *   **Structured Output:** Ensure the LLM returns the data in a predictable format (e.g., JSON) for downstream processing.

## Phase 4: Report & Email Generation via Groq LLM
**Goal:** Use the Groq LLM to write the final email draft and the one-page pulse report.
*   **Tasks:**
    *   **Report Generation:** Pass the structured output (Top 3 themes, 3 quotes, 3 actions) back to the Groq LLM to craft a clean, scannable Markdown or plain text document for the Google Doc.
    *   **Email Draft Generation:** Prompt the Groq LLM to write a concise email draft summarizing the pulse and linking to the document.
    *   **Word-Count Constraint:** Prompt the LLM strictly to keep the final pulse report ≤250 words, and implement a validation step to ensure this constraint is met.

## Phase 5: MCP Client Integrations (Google Docs & Gmail)
**Goal:** Build an MCP Client to automate the distribution of the pulse. The actual Google Docs and Gmail MCP servers will be built in a separate project and integrated here.
*   **Tasks:**
    *   **Google Docs Integration:** 
        *   Implement an MCP Client to connect to the custom Google Docs MCP Server (hosted separately).
        *   Call the appropriate MCP tool to create a new Document or append to an existing one using the formatted report from Phase 4.
        *   Retrieve the URL/link of the updated document.
    *   **Gmail Integration:**
        *   Implement an MCP Client to connect to the custom Gmail MCP Server (hosted separately).
        *   Call the MCP tool to create a draft email containing a brief summary and the link to the Google Doc.
        *   Target the draft to the configured alias/self-email address.

## Phase 6: End-to-End Orchestration & Testing
**Goal:** Tie all components together into a single, executable workflow and validate the system.
*   **Tasks:**
    *   Create a main orchestrator script (`main.js` or `main.py`) that chains the phases: Ingestion -> Sanitization -> LLM Analysis -> Formatting -> Docs MCP -> Gmail MCP.
    *   Run end-to-end tests using a small sample of mock public reviews.
    *   Verify that no PII leaks in the final Doc or Email.
    *   Verify that the Gmail draft is successfully created without relying on direct REST API calls.
