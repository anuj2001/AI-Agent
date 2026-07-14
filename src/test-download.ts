import * as dotenv from 'dotenv';
import { downloadAllReviews, filterReviews } from './ingestion';

dotenv.config();

const run = async () => {
    const playStoreId = process.env.PLAY_STORE_APP_ID;
    const appStoreId = process.env.APP_STORE_APP_ID;

    console.log(`Starting download for PlayStore: ${playStoreId}, AppStore: ${appStoreId}`);
    
    // Fetch a large chunk to try and cover the last 12 weeks
    const allReviews = await downloadAllReviews(playStoreId, appStoreId, 1000);
    
    console.log(`Total raw reviews downloaded: ${allReviews.length}`);
    
    // Filter to strictly the last 12 weeks
    const twelveWeeksReviews = filterReviews(allReviews, 12);
    
    console.log(`Reviews in the last 12 weeks (with text): ${twelveWeeksReviews.length}`);
    if (twelveWeeksReviews.length > 0) {
        console.log(`Sample review: [${twelveWeeksReviews[0].date.toISOString()}] ${twelveWeeksReviews[0].title} - ${twelveWeeksReviews[0].text.substring(0, 50)}...`);
    }
};

run().catch(console.error);
