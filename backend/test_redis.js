const redis = require('redis');

async function testRedis() {
    console.log('Testing Redis connection...');

    const client = redis.createClient({
        socket: {
            host: process.env.REDIS_HOST || '127.0.0.1',
            port: process.env.REDIS_PORT || 6379
        }
    });

    client.on('error', (err) => {
        console.error('❌ Redis Client Error:', err.message);
    });

    client.on('connect', () => {
        console.log('✅ Redis connection established!');
    });

    client.on('ready', () => {
        console.log('✅ Redis client is ready!');
    });

    try {
        await client.connect();
        console.log('✅ Successfully connected to Redis!');

        // Test a simple operation
        await client.set('test:key', 'Hello Redis!');
        const value = await client.get('test:key');
        console.log('✅ Test value stored and retrieved:', value);

        await client.del('test:key');
        console.log('✅ Test key deleted successfully');

        await client.quit();
        console.log('✅ Redis connection closed');
        console.log('\n🎉 Redis is working perfectly!');
    } catch (error) {
        console.error('❌ Redis connection failed:', error.message);
        console.error('\n⚠️  Make sure Redis is running on localhost:6379');
        console.error('   You can start Redis with Docker:');
        console.error('   docker run -d --name redis-server -p 6379:6379 redis:latest');
    }
}

testRedis();
