# Edge Cases & Corner Scenarios

This document outlines potential edge cases for the App Review Pulse Generator and the strategies to handle them gracefully.

## 1. Data Ingestion & Parsing

| Scenario | Handling Strategy |
| :--- | :--- |
| **Empty or Missing Exports** <br> The CSV/JSON file is empty, or there are zero reviews in the last 8–12 weeks. | Abort the pipeline early and log a message. Optionally, trigger an email via the Gmail MCP stating: "No new reviews for this period." |
| **Missing Review Text** <br> Users leave a star rating but no text. | Filter out text-less reviews during the ingestion phase before passing data to the LLM. |
| **Inconsistent Date Formats** <br> App Store and Play Store use different date string formats. | Implement a robust date parsing utility (e.g., `date-fns` or Python's `datetime`) with fallback formats to standardize dates prior to the 8-12 week filter. |
| **Non-English Reviews** <br> Reviews contain unsupported languages or mixed languages. | Instruct the Groq LLM in the prompt to either translate non-English reviews into English for theming, or explicitly ignore them if out of scope. |

## 2. PII Sanitization

| Scenario | Handling Strategy |
| :--- | :--- |
| **Creative PII Obfuscation** <br> e.g., "john dot doe at email dot com" or "phone is 555 space 1234". | Use aggressive regex patterns for standard PII. Additionally, instruct the Groq LLM in the system prompt to explicitly act as a secondary filter and redact any remaining identifiable info before generating quotes. |
| **False Positives** <br> Valid product terms that look like names or IDs get redacted. | Maintain an "allowlist" of known product terms, brand names, or technical jargon to prevent them from being scrubbed. |

## 3. Groq LLM / Theming Engine

| Scenario | Handling Strategy |
| :--- | :--- |
| **Insufficient Data for Constraints** <br> Only 1 or 2 reviews exist, making it impossible to extract "Top 3 themes" or "3 quotes." | Add conditional logic in the prompt: "Extract *up to* 3 themes. If fewer exist, extract what is available." Update the validation layer to accept `< 3` items without throwing an error. |
| **LLM Hallucinates Quotes** <br> The LLM slightly modifies or invents quotes instead of extracting verbatim. | Implement a post-processing validation check: use string matching (or fuzzy matching) to verify that the LLM's generated quotes actually exist as substrings within the raw ingested reviews. If a quote fails, drop it or retry. |
| **Malformed JSON Output** <br> The LLM responds with plain text or invalid JSON instead of the requested structure. | Use structured output parsing (e.g., Pydantic with Instructor, or explicit JSON-schema prompting). Implement a retry mechanism (max 3 retries) if the JSON parse fails. |
| **Word Count Exceeded** <br> The generated pulse report exceeds the ≤250 word limit. | The system should truncate non-essential parts (e.g., trim the action items or reduce quote length with `[...]`) or make a second "summarization" call to Groq to strictly enforce the length. |
| **Groq API Rate Limits / Downtime** <br> HTTP 429 or 500 errors from Groq. | Implement exponential backoff for retries. If the service is completely down, fail gracefully and log the error for a manual retry. |

## 4. MCP Client Integration

| Scenario | Handling Strategy |
| :--- | :--- |
| **Custom MCP Servers Unreachable** <br> The separate Google Docs or Gmail MCP servers are down. | The orchestrator should catch connection timeouts, save the generated pulse report locally (e.g., as a `.md` file), and log an alert so the report isn't lost. |
| **Google Docs/Gmail API Limits** <br> The custom MCP server hits upstream Google API quotas. | The MCP client should handle standard HTTP 429 responses from the MCP server and implement exponential backoff. |
