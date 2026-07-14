# Architecture Document: App Review Pulse Generator

This document outlines the architectural design for the App Review Pulse Generator, a system that transforms raw app store reviews into actionable insights and delivers them to stakeholders via Google Docs and Gmail.

## 1. System Overview

The system automates the ingestion, analysis, and distribution of user feedback. It reads exported public reviews, applies natural language processing (via LLMs) to sanitize and cluster the feedback, and leverages the Model Context Protocol (MCP) to interact with Google services without custom OAuth plumbing.

```mermaid
flowchart TD
    subgraph Data Sources
        AS[App Store Export]
        PS[Play Store Export]
    end

    subgraph Core Engine
        Ingest[Data Ingestion Module]
        Sanitize[PII Sanitization]
        Analyzer[Groq LLM / Theming Engine]
        Formatter[Groq LLM / Report & Email Generator]
    end

    subgraph MCP Integrations
        DocsMCP[Google Docs MCP Server]
        GmailMCP[Gmail MCP Server]
    end

    AS --> Ingest
    PS --> Ingest
    Ingest --> Sanitize
    Sanitize --> Analyzer
    Analyzer --> Formatter
    Formatter --> DocsMCP
    Formatter --> GmailMCP
```

## 2. Core Components

### 2.1 Data Ingestion Module
*   **Purpose**: Reads public review exports (e.g., CSV, JSON) from the last 8-12 weeks.
*   **Key Fields Extracted**: Rating, Title, Text, and Date.
*   **Constraint Checklist**: Ensures data is sourced from public exports only (no scraping behind logins).

### 2.2 PII Sanitization Layer
*   **Purpose**: Enforces strict privacy constraints before analysis.
*   **Action**: Strips out usernames, email addresses, device IDs, or any identifiable information from the review text to ensure that quotes are completely anonymous.

### 2.3 Groq LLM / Theming Engine
*   **Purpose**: Uses Groq LLM to process the sanitized reviews to extract themes and actionable insights.
*   **Responsibilities**:
    *   **Clustering**: Groups reviews into a maximum of 5 predefined or dynamically generated themes (e.g., onboarding, payments).
    *   **Prioritization**: Identifies the top 3 themes based on frequency or sentiment severity.
    *   **Quote Extraction**: Selects 3 real, verbatim user quotes (without inventing wording).
    *   **Action Generation**: Proposes 3 concrete action ideas based directly on the identified themes.

### 2.4 Groq LLM / Report & Email Generator
*   **Purpose**: Uses Groq LLM to distill the structured output into a scannable, one-page weekly note and draft the notification email.
*   **Constraint Checklist**: Ensures the note is concise (≤250 words where applicable) and strictly adheres to the requested format (themes, quotes, actions).

## 3. Integration Architecture (MCP Client)

To avoid maintaining bespoke Google API integrations (OAuth, REST clients) within the core engine, the application acts as an **MCP Client**. It integrates with custom **Model Context Protocol (MCP)** servers for Google Docs and Gmail. Note: These MCP servers will be built and maintained as a separate project, but integrated with this client.

*   **Google Docs MCP Server**: The client sends the formatted markdown/text from the Report Formatter to the custom Docs MCP Server to create or update a Google Document. This document acts as the persistent "weekly pulse" for Product, Support, and Leadership teams.
*   **Gmail MCP Server**: The client sends a notification template with a link to the generated Google Doc to the custom Gmail MCP Server to create a draft email in the user's (or alias's) Gmail account.

## 4. Security & Privacy Constraints

1.  **No Direct Credentials Handling**: Authentication to Google Workspace is completely delegated to the MCP servers. The core engine only knows how to speak the MCP protocol.
2.  **No PII in Artifacts**: The sanitization layer guarantees that no personally identifiable information makes it into the LLM prompts, the Google Doc, or the Gmail draft.
3.  **TOS Compliance**: Scraping is strictly prohibited. The system relies entirely on authorized platform exports.
