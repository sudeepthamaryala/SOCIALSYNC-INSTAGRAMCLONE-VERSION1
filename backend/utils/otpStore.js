// Redis-based OTP Storage
// Uses Redis for scalable, distributed OTP storage

const redis = require('redis');

const OTP_EXPIRY_TIME = 10 * 60; // 10 minutes in seconds (Redis uses seconds)

// Create Redis client
let redisClient;

/**
 * Initialize Redis connection
 */
async function initializeRedis() {
    if (!redisClient) {
        redisClient = redis.createClient({
            host: process.env.REDIS_HOST || '127.0.0.1',
            port: process.env.REDIS_PORT || 6379,
            password: process.env.REDIS_PASSWORD || undefined,
            socket: {
                reconnectStrategy: (retries) => {
                    if (retries > 10) {
                        console.error('Redis: Max reconnection attempts reached');
                        return new Error('Redis connection failed');
                    }
                    return retries * 100; // Exponential backoff
                }
            }
        });

        redisClient.on('error', (err) => {
            console.error('Redis Client Error:', err);
        });

        redisClient.on('connect', () => {
            console.log('✓ Connected to Redis');
        });

        await redisClient.connect();
    }
    return redisClient;
}

/**
 * Generate a random 6-digit OTP
 */
function generateOTP() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Store OTP for an email in Redis
 * @param {string} email - User's email address
 * @param {string} otp - Generated OTP
 */
async function storeOTP(email, otp) {
    try {
        await initializeRedis();

        const key = `otp:${email.toLowerCase()}`;
        const data = JSON.stringify({
            otp,
            createdAt: Date.now(),
            verified: false
        });

        // Store with automatic expiry (10 minutes)
        await redisClient.setEx(key, OTP_EXPIRY_TIME, data);
        console.log(`OTP stored for ${email} (expires in ${OTP_EXPIRY_TIME}s)`);
    } catch (error) {
        console.error('Error storing OTP in Redis:', error);
        throw new Error('Failed to store OTP');
    }
}

/**
 * Verify OTP for an email
 * @param {string} email - User's email address
 * @param {string} otp - OTP to verify
 * @returns {boolean} - True if OTP is valid, false otherwise
 */
async function verifyOTP(email, otp) {
    try {
        await initializeRedis();

        const key = `otp:${email.toLowerCase()}`;
        const data = await redisClient.get(key);

        if (!data) {
            return false; // OTP not found or expired
        }

        const stored = JSON.parse(data);
        return stored.otp === otp;
    } catch (error) {
        console.error('Error verifying OTP:', error);
        return false;
    }
}

/**
 * Mark OTP as verified
 * @param {string} email - User's email address
 */
async function markOTPVerified(email) {
    try {
        await initializeRedis();

        const key = `otp:${email.toLowerCase()}`;
        const data = await redisClient.get(key);

        if (data) {
            const stored = JSON.parse(data);
            stored.verified = true;

            // Get remaining TTL and update with verified flag
            const ttl = await redisClient.ttl(key);
            if (ttl > 0) {
                await redisClient.setEx(key, ttl, JSON.stringify(stored));
            }
        }
    } catch (error) {
        console.error('Error marking OTP as verified:', error);
    }
}

/**
 * Check if OTP is verified
 * @param {string} email - User's email address
 * @returns {boolean} - True if OTP is verified
 */
async function isOTPVerified(email) {
    try {
        await initializeRedis();

        const key = `otp:${email.toLowerCase()}`;
        const data = await redisClient.get(key);

        if (!data) {
            return false;
        }

        const stored = JSON.parse(data);
        return stored.verified === true;
    } catch (error) {
        console.error('Error checking OTP verification:', error);
        return false;
    }
}

/**
 * Delete OTP for an email
 * @param {string} email - User's email address
 */
async function deleteOTP(email) {
    try {
        await initializeRedis();

        const key = `otp:${email.toLowerCase()}`;
        await redisClient.del(key);
        console.log(`OTP deleted for ${email}`);
    } catch (error) {
        console.error('Error deleting OTP:', error);
    }
}

/**
 * Get stored OTP data (for debugging)
 * @param {string} email - User's email address
 */
async function getOTPData(email) {
    try {
        await initializeRedis();

        const key = `otp:${email.toLowerCase()}`;
        const data = await redisClient.get(key);
        return data ? JSON.parse(data) : null;
    } catch (error) {
        console.error('Error getting OTP data:', error);
        return null;
    }
}

/**
 * Close Redis connection gracefully
 */
async function closeRedis() {
    if (redisClient) {
        await redisClient.quit();
        console.log('Redis connection closed');
    }
}

module.exports = {
    initializeRedis,
    generateOTP,
    storeOTP,
    verifyOTP,
    markOTPVerified,
    isOTPVerified,
    deleteOTP,
    getOTPData,
    closeRedis
};
