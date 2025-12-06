const http = require('http');

function request(path, method, body, token) {
    return new Promise((resolve, reject) => {
        const data = body ? JSON.stringify(body) : '';
        const options = {
            hostname: '127.0.0.1',
            port: 3000,
            path: '/api' + path,
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': data.length
            }
        };

        if (token) {
            options.headers['Authorization'] = `Bearer ${token}`;
        }

        const req = http.request(options, (res) => {
            let responseBody = '';
            res.setEncoding('utf8');
            res.on('data', (chunk) => responseBody += chunk);
            res.on('end', () => {
                try {
                    resolve({ status: res.statusCode, body: JSON.parse(responseBody) });
                } catch (e) {
                    console.log("Raw body:", responseBody);
                    resolve({ status: res.statusCode, body: responseBody });
                }
            });
        });

        req.on('error', reject);
        if (data) req.write(data);
        req.end();
    });
}

async function test() {
    try {
        const timestamp = Date.now();
        // 1. Register
        console.log('Registering...');
        const loginRes = await request('/auth/register', 'POST', {
            username: `testuser_${timestamp}`,
            email: `test_${timestamp}@example.com`,
            password: 'password123',
            fullName: 'Test User'
        });

        if (!loginRes.body.success) {
            console.error('Registration failed:', loginRes.body);
            return;
        }

        const token = loginRes.body.token;
        console.log('Registration/Login successful. Token obtained.');

        // 2. Fetch Notifications
        console.log('Fetching notifications...');
        const notifRes = await request('/users/notifications/all', 'GET', null, token);
        console.log('Notifications Status:', notifRes.status);
        console.log('Notifications Body:', JSON.stringify(notifRes.body, null, 2));

        // 3. Get Suggestions
        console.log('Fetching suggestions...');
        const suggRes = await request('/users/suggestions/mutuals', 'GET', null, token);
        console.log('Suggestions Status:', suggRes.status);
        console.log('Suggestions Body:', JSON.stringify(suggRes.body, null, 2));

        // 4. Mark Read
        console.log('Marking Read...');
        const markRes = await request('/users/notifications/mark-read', 'POST', {}, token);
        console.log('Mark Read Status:', markRes.status);
        console.log('Mark Read Body:', JSON.stringify(markRes.body, null, 2));

    } catch (error) {
        console.error('Test failed:', error);
    }
}

test();
