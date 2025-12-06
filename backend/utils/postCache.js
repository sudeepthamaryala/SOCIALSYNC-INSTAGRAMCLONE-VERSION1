// Redis-based Post Caching for Edit Operations
// Stores post data temporarily during edit flow to improve performance

const redis = require('redis');

const EDIT_CACHE_TTL = 15 * 60; // 15 minutes in seconds
let redisClient;

/**
 * Initialize Redis connection (reuse existing connection if available)
 */
async function getRedisClient() {
    if (!redisClient) {
        redisClient = redis.createClient({
            host: process.env.REDIS_HOST || '127.0.0.1',
            port: process.env.REDIS_PORT || 6379,
            password: process.env.REDIS_PASSWORD || undefined,
            retry_strategy: (options) => {
                if (options.attempt > 10) {
                    console.error('Redis: Max reconnection attempts reached');
                    return new Error('Redis connection failed');
                }
                return Math.min(options.attempt * 100, 3000);
            }
        });

        redisClient.on('error', (err) => {
            console.error('Redis Client Error:', err);
        });

        redisClient.on('connect', () => {
            console.log('✓ Post Cache: Connected to Redis');
        });

        await redisClient.connect();
    }
    return redisClient;
}

/**
 * Generate cache key for post edit data
 */
function getCacheKey(userId, postId) {
    return `post_edit:${userId}:${postId}`;
}

/**
 * Cache post data for editing
 * @param {string} userId - User ID who is editing
 * @param {string} postId - Post ID being edited
 * @param {object} postData - Post data to cache (caption, location, taggedUsers, etc.)
 */
async function cachePostForEdit(userId, postId, postData) {
    try {
        const client = await getRedisClient();
        const key = getCacheKey(userId, postId);

        const data = JSON.stringify({
            postId,
            userId,
            caption: postData.caption || '',
            location: postData.location || '',
            taggedUsers: postData.taggedUsers || [],
            images: postData.images || [],
            cachedAt: new Date().toISOString()
        });

        await client.setEx(key, EDIT_CACHE_TTL, data);
        console.log(`✓ Cached post ${postId} for editing (TTL: ${EDIT_CACHE_TTL}s)`);
        return true;
    } catch (error) {
        console.error('Error caching post for edit:', error);
        throw error;
    }
}

/**
 * Retrieve cached post data
 * @param {string} userId - User ID who is editing
 * @param {string} postId - Post ID being edited
 */
async function getCachedPost(userId, postId) {
    try {
        const client = await getRedisClient();
        const key = getCacheKey(userId, postId);

        const data = await client.get(key);

        if (!data) {
            return null;
        }

        return JSON.parse(data);
    } catch (error) {
        console.error('Error retrieving cached post:', error);
        return null; // Gracefully fail, will fetch from DB
    }
}

/**
 * Clear cached post data
 * @param {string} userId - User ID who was editing
 * @param {string} postId - Post ID that was being edited
 */
async function clearPostCache(userId, postId) {
    try {
        const client = await getRedisClient();
        const key = getCacheKey(userId, postId);

        await client.del(key);
        console.log(`✓ Cleared cache for post ${postId}`);
        return true;
    } catch (error) {
        console.error('Error clearing post cache:', error);
        return false;
    }
}

/**
 * Close Redis connection gracefully
 */
async function closePostCacheRedis() {
    if (redisClient) {
        await redisClient.quit();
        console.log('Post Cache: Redis connection closed');
    }
}

module.exports = {
    cachePostForEdit,
    getCachedPost,
    clearPostCache,
    closePostCacheRedis
};
