import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";
import EventSource from "eventsource";
// @ts-ignore
global.EventSource = EventSource;

const MCP_SERVER_URL = "https://mcp-server-production-adb9.up.railway.app/sse";

/**
 * Helper function to create and connect an MCP client via SSE.
 */
const createSSEClient = async (): Promise<{ client: Client, transport: SSEClientTransport }> => {
    const transport = new SSEClientTransport(new URL(MCP_SERVER_URL));
    const client = new Client(
        { name: "pulse-generator-client", version: "1.0.0" },
        { capabilities: {} }
    );
    await client.connect(transport);
    return { client, transport };
};

/**
 * Connects to the Docs MCP server and appends the pulse report to an existing document.
 */
export const sendToDocsMCP = async (reportContent: string): Promise<string | null> => {
    const documentId = process.env.GOOGLE_DOC_ID;
    if (!documentId) {
        console.warn("GOOGLE_DOC_ID not set in .env. Skipping Google Docs integration.");
        return "[Google Doc Skipping - No ID Configured]";
    }
    
    try {
        console.log("Connecting to Remote MCP Server (Docs)...");
        const { client, transport } = await createSSEClient();
        
        const result = await client.callTool({
            name: "append_to_google_doc",
            arguments: {
                documentId: documentId,
                content: `\n\n--- Weekly App Review Pulse - ${new Date().toISOString().split('T')[0]} ---\n\n${reportContent}`
            }
        });
        
        if (result.isError) {
            console.error("Docs MCP Error:", result.content);
            return null;
        }

        console.log(`Document appended successfully!`);
        await transport.close();
        return `https://docs.google.com/document/d/${documentId}/edit`;
        
    } catch (error) {
        console.error("Failed to execute Docs MCP tool:", error);
        return null;
    }
};

/**
 * Connects to the Gmail MCP server and sends an email containing the summary.
 */
export const sendToGmailMCP = async (emailDraftBody: string, documentUrl: string): Promise<boolean> => {
    // If user provided a comma separated list, split it or just pass it directly. The schema accepts a string or array.
    const emailAlias = process.env.GMAIL_TARGET_ALIAS || "user@example.com";

    try {
        console.log("Connecting to Remote MCP Server (Gmail)...");
        const { client, transport } = await createSSEClient();
        
        // Inject the document URL into the draft placeholder if present
        const finalEmailBody = emailDraftBody.replace("[LINK_TO_DOC]", documentUrl);
        
        const result = await client.callTool({
            name: "send_email",
            arguments: {
                to: emailAlias,
                subject: `Weekly App Review Pulse - ${new Date().toISOString().split('T')[0]}`,
                emailBody: finalEmailBody,
                bodyType: "Plain Text"
            }
        });

        if (result.isError) {
            console.error("Gmail MCP Error:", JSON.stringify(result.content, null, 2));
            return false;
        }

        console.log("Email sent successfully!");
        await transport.close();
        return true;
        
    } catch (error) {
        console.error("Failed to execute Gmail MCP tool:", error);
        return false;
    }
};
