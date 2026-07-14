import gplay from 'google-play-scraper';
import appStore from 'app-store-scraper';
import { Review } from '../types';

/**
 * Fetch reviews from the Google Play Store
 */
export const fetchPlayStoreReviews = async (appId: string, limit: number = 100): Promise<Review[]> => {
    console.log(`Fetching up to ${limit} reviews from Play Store for app: ${appId}...`);
    try {
        const response = await gplay.reviews({
            appId,
            sort: gplay.sort.NEWEST,
            num: limit
        });
        
        return response.data.map(review => ({
            id: review.id || Math.random().toString(),
            source: 'PlayStore',
            date: new Date(review.date),
            rating: review.score,
            title: review.title || '',
            text: review.text,
            version: review.version || ''
        }));
    } catch (error) {
        console.error(`Error fetching Play Store reviews for ${appId}:`, error);
        return [];
    }
};

/**
 * Fetch reviews from the Apple App Store
 */
export const fetchAppStoreReviews = async (appId: string, limit: number = 100): Promise<Review[]> => {
    console.log(`Fetching up to ${limit} reviews from App Store for app: ${appId}...`);
    try {
        const response = await appStore.reviews({
            appId,
            sort: appStore.sort.RECENT,
            page: 1, // App Store scraper pagination (max ~10 pages of 50)
        });
        
        return response.slice(0, limit).map(review => ({
            id: review.id || Math.random().toString(),
            source: 'AppStore',
            date: new Date(review.updated || new Date()), // date field might be 'updated' depending on response version
            rating: review.score,
            title: review.title || '',
            text: review.text,
            version: review.version || ''
        }));
    } catch (error) {
        console.error(`Error fetching App Store reviews for ${appId}:`, error);
        return [];
    }
};

/**
 * Download reviews from both stores and combine them
 */
export const downloadAllReviews = async (playStoreId?: string, appStoreId?: string, limit: number = 100): Promise<Review[]> => {
    let playReviews: Review[] = [];
    let appReviews: Review[] = [];

    if (playStoreId) {
        playReviews = await fetchPlayStoreReviews(playStoreId, limit);
    }
    
    if (appStoreId) {
        appReviews = await fetchAppStoreReviews(appStoreId, limit);
    }

    return [...playReviews, ...appReviews];
};
