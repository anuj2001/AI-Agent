import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";
import EventSource from "eventsource";
// @ts-ignore
global.EventSource = EventSource;

async function run() {
    console.log("Connecting to MCP server...");
    const transport = new SSEClientTransport(new URL("https://mcp-server-production-adb9.up.railway.app/sse"));
    const client = new Client(
        { name: "pulse-generator-client", version: "1.0.0" },
        { capabilities: {} }
    );
    await client.connect(transport);
    console.log("Connected!");

    const tools = await client.listTools();
    console.log(JSON.stringify(tools, null, 2));
    
    await transport.close();
}

run().catch(console.error);
