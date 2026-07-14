import express from 'express';
import path from 'path';
import { runPipeline } from './main';
import * as dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001; // Avoid colliding with MCP server port if running locally

// Serve static files from the "public" directory
app.use(express.static(path.join(__dirname, '../public')));
app.use(express.json());

// API endpoint to trigger the AI Agent pipeline
app.post('/api/trigger', async (req, res) => {
    // Run asynchronously to avoid browser timeout (the pipeline takes ~2 mins)
    runPipeline().catch(console.error);
    
    // Respond immediately
    res.json({ success: true, message: "Pipeline triggered successfully!" });
});

app.listen(PORT, () => {
    console.log(`🚀 AI Agent Frontend running at http://localhost:${PORT}`);
});
