import * as fs from 'fs';
import { parse } from 'csv-parse/sync';
import { Review } from '../types';

export * from './download';

/**
 * Parses a CSV export file and returns an array of Review objects.
 * Expects headers: id, source, date, rating, title, text, version (case-insensitive)
 */
export const ingestReviews = (filePath: string): Review[] => {
    if (!fs.existsSync(filePath)) {
        console.warn(`[Ingestion] File not found: ${filePath}`);
        return [];
    }

    const fileContent = fs.readFileSync(filePath, 'utf-8');
    if (!fileContent.trim()) {
        console.warn(`[Ingestion] File is empty: ${filePath}`);
        return [];
    }

    try {
        const records = parse(fileContent, {
            columns: header => header.map((column: string) => column.toLowerCase().trim()),
            skip_empty_lines: true
        });

        const reviews: Review[] = records.map((record: any, index: number) => {
            const rawDate = record.date || new Date().toISOString();
            return {
                id: record.id || `gen-id-${index}`,
                source: record.source || 'Unknown',
                date: new Date(rawDate),
                rating: parseInt(record.rating, 10) || 0,
                title: record.title || '',
                text: record.text || '',
                version: record.version || ''
            };
        });

        return reviews;
    } catch (error) {
        console.error(`[Ingestion] Error parsing CSV:`, error);
        return [];
    }
};

/**
 * Filters out reviews older than the specified number of weeks, and those missing text.
 * Also filters out reviews with < 8 words, containing emojis, or written in Hindi.
 */
export const filterReviews = (reviews: Review[], maxAgeWeeks: number = 12): Review[] => {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - (maxAgeWeeks * 7));

    // Regex for detecting emojis
    const emojiRegex = /\p{Extended_Pictographic}/u;
    
    // Regex for detecting Devanagari script (Hindi)
    const hindiRegex = /[\u0900-\u097F]/;

    return reviews.filter(review => {
        const text = review.text || '';
        
        // 1. Must have text
        if (text.trim().length === 0) return false;

        // 2. Must be recent enough
        if (review.date < cutoffDate) return false;

        // 3. Must have at least 8 words
        const wordCount = text.trim().split(/\s+/).filter(w => w.length > 0).length;
        if (wordCount < 8) return false;

        // 4. Must NOT contain emojis
        if (emojiRegex.test(text)) return false;

        // 5. Must NOT contain Hindi (Devanagari)
        if (hindiRegex.test(text)) return false;

        return true;
    });
};
