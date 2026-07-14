import * as dotenv from 'dotenv';
import { downloadAllReviews, filterReviews } from './ingestion';
import { sanitizePII } from './sanitization';
import { extractThemesAndDraft, generateReportAndEmail } from './llm';
import { sendToDocsMCP, sendToGmailMCP } from './mcp';

// Load environment variables
dotenv.config();
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'; // Bypass for app-store-scraper cert issues

const runPipeline = async () => {
    console.log("==========================================");
    console.log("   🚀 Pulse Report Generator Pipeline 🚀");
    console.log("==========================================\n");

    try {
        // --- Phase 1 & 2: Ingestion and Filtering ---
        console.log("[1/6] Starting Data Ingestion...");
        const playStoreId = process.env.PLAY_STORE_APP_ID;
        const appStoreId = process.env.APP_STORE_APP_ID;
        
        // Fetch raw reviews (Requesting up to 5000 to cover 12 weeks of volume)
        let rawReviews = await downloadAllReviews(playStoreId, appStoreId, 5000);
        console.log(`      ✓ Fetched ${rawReviews.length} raw reviews from stores.`);

        if (rawReviews.length === 0) {
            console.log("      ⚠️ No reviews found. Aborting pipeline.");
            return;
        }

        console.log("[2/6] Filtering and Sanitizing...");
        // Filter out >12 weeks, <8 words, emojis, hindi
        const validReviews = filterReviews(rawReviews, 12);
        console.log(`      ✓ ${validReviews.length} reviews passed quality filters.`);

        if (validReviews.length === 0) {
            console.log("      ⚠️ No valid reviews left after filtering. Aborting pipeline.");
            return;
        }

        // Apply PII Sanitization
        const sanitizedReviews = validReviews.map(review => ({
            ...review,
            text: sanitizePII(review.text)
        }));
        console.log(`      ✓ PII successfully scrubbed from ${sanitizedReviews.length} reviews.`);

        // Protect Groq Free Tier TPM Limit (1,000 TPM max!)
        // 1000 tokens is roughly 4000 chars (input + output). We can only send about 10 reviews.
        const reviewsForLLM = sanitizedReviews.slice(0, 10);
        console.log(`      ✓ Passing top ${reviewsForLLM.length} reviews to Groq to respect the strict 1K TPM limit.`);

        // --- Phase 3: LLM Analysis ---
        console.log("\n[3/6] Running LLM Theming Analysis (Groq)...");
        const themingResult = await extractThemesAndDraft(reviewsForLLM);
        
        if (!themingResult) {
            console.error("      ❌ LLM Analysis failed.");
            return;
        }
        console.log("      ✓ Successfully extracted themes, quotes, and action ideas.");

        // IMPORTANT: We must wait 65 seconds before calling the LLM again because Phase 3
        // consumed the entire 1,000 Tokens Per Minute (TPM) allowance.
        console.log("\n      ⏳ Waiting 65 seconds to reset Groq 1K TPM rate limit before Phase 4...");
        await new Promise(resolve => setTimeout(resolve, 65000));

        // --- Phase 4: Report Generation ---
        console.log("\n[4/6] Generating Final Pulse Report and Email Draft...");
        const contentOutput = await generateReportAndEmail(themingResult);
        
        if (!contentOutput) {
            console.error("      ❌ Report generation failed.");
            return;
        }
        
        console.log("      ✓ Report generated! (Length constraint validated)");

        // --- Phase 5: MCP Integration ---
        console.log("\n[5/6] Sending to Google Docs via MCP...");
        let documentUrl = await sendToDocsMCP(contentOutput.report);

        if (!documentUrl) {
            console.log("      ⚠️ Docs MCP failed or not configured. Using placeholder link for Gmail.");
            documentUrl = "[Docs Link Unavailable]";
        }

        console.log("\n[6/6] Creating Gmail Draft via MCP...");
        const gmailSuccess = await sendToGmailMCP(contentOutput.emailDraft, documentUrl);
        
        if (!gmailSuccess) {
            console.log("      ⚠️ Gmail MCP failed or not configured.");
        } else {
            console.log("      ✓ Pipeline fully executed! Email draft is ready in your inbox.");
        }

        console.log("\n==========================================");
        console.log("              ✅ DONE ✅");
        console.log("==========================================");

    } catch (error) {
        console.error("\n❌ Pipeline encountered a fatal error:", error);
    }
};

export { runPipeline };
