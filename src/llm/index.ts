import { Groq } from "groq-sdk";
import { Review, ThemingResult } from "../types";

export const extractThemesAndDraft = async (reviews: Review[]): Promise<ThemingResult | null> => {
    if (!process.env.GROQ_API_KEY) {
        console.error("Missing GROQ_API_KEY in environment variables.");
        return null;
    }

    if (reviews.length === 0) {
        console.warn("No reviews provided to the LLM engine.");
        return null;
    }

    const groq = new Groq({
        apiKey: process.env.GROQ_API_KEY,
    });

    // Formatting reviews for the prompt
    const reviewTextBlocks = reviews.map(r => `[Rating: ${r.rating}/5] ${r.title ? r.title + ' - ' : ''}${r.text}`).join('\n\n');

    const systemPrompt = `
You are an expert product analyst. Your task is to analyze a batch of user reviews and extract key insights.
You must follow these strict rules:
1. Identify up to 5 major themes from the reviews, but ONLY output the top 3 themes.
2. Extract exactly 3 verbatim user quotes that best represent the top themes. You must not invent or alter any wording.
3. Generate exactly 3 actionable ideas for the product team based on these themes.
4. If there are fewer than 3 reviews or themes, output what is available, but do not hallucinate data.

You must respond in valid JSON matching this schema:
{
  "topThemes": ["theme1", "theme2", "theme3"],
  "quotes": ["quote1", "quote2", "quote3"],
  "actionIdeas": ["idea1", "idea2", "idea3"]
}
`;

    try {
        console.log(`Sending ${reviews.length} reviews to Groq for analysis...`);
        const completion = await groq.chat.completions.create({
            messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: `Here are the sanitized reviews:\n\n${reviewTextBlocks}` }
            ],
            model: "llama-3.3-70b-versatile", // Updated model per new constraints
            response_format: { type: "json_object" },
            temperature: 0.2, // Low temperature for consistent JSON output
        });

        const rawJson = completion.choices[0]?.message?.content;
        if (!rawJson) throw new Error("No response from Groq.");

        const result: ThemingResult = JSON.parse(rawJson);
        
        // Basic fallback validation
        result.topThemes = result.topThemes || [];
        result.quotes = result.quotes || [];
        result.actionIdeas = result.actionIdeas || [];

        return result;

    } catch (error) {
        console.error("Error analyzing reviews with Groq LLM:", error);
        return null;
    }
};

export const generateReportAndEmail = async (themingResult: ThemingResult): Promise<{ report: string, emailDraft: string } | null> => {
    if (!process.env.GROQ_API_KEY) {
        console.error("Missing GROQ_API_KEY in environment variables.");
        return null;
    }

    const groq = new Groq({
        apiKey: process.env.GROQ_API_KEY,
    });

    const systemPrompt = `
You are an expert product analyst and communicator. You are given a structured set of themes, quotes, and action ideas derived from user reviews.
Your task is to generate two distinct texts in a JSON response:
1. "report": A clean, scannable Markdown report containing the top themes, exactly 3 user quotes, and exactly 3 action ideas. It must be highly readable.
2. "emailDraft": A concise email draft summarizing the pulse. Include a placeholder [LINK_TO_DOC] where the report will be linked.

CRITICAL CONSTRAINT: The "report" MUST be <= 250 words. Do not exceed this limit. Be concise.

Return valid JSON matching this schema:
{
  "report": "markdown content here",
  "emailDraft": "email body here"
}
`;

    try {
        console.log(`Generating final report and email draft via Groq...`);
        let attempt = 1;
        let report = '';
        let emailDraft = '';

        while (attempt <= 3) {
            const completion = await groq.chat.completions.create({
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: `Structured Insights:\n${JSON.stringify(themingResult, null, 2)}` }
                ],
                model: "llama-3.3-70b-versatile", 
                response_format: { type: "json_object" },
                temperature: 0.3,
            });

            const rawJson = completion.choices[0]?.message?.content;
            if (!rawJson) throw new Error("No response from Groq.");

            const result = JSON.parse(rawJson);
            report = result.report || '';
            emailDraft = result.emailDraft || '';

            // Word count validation
            const wordCount = report.trim().split(/\s+/).length;
            if (wordCount <= 250) {
                console.log(`Report generation successful on attempt ${attempt} (${wordCount} words).`);
                break;
            } else {
                console.warn(`Attempt ${attempt}: Report exceeded 250 words (${wordCount} words). Retrying...`);
                if (attempt === 3) {
                    console.warn(`Max retries reached. Forcing truncation...`);
                    // Simple forced truncation
                    report = report.split(/\s+/).slice(0, 250).join(' ') + '\n\n*(Truncated to meet length constraint)*';
                }
            }
            attempt++;
        }

        return { report, emailDraft };

    } catch (error) {
        console.error("Error generating report/email with Groq LLM:", error);
        return null;
    }
};
