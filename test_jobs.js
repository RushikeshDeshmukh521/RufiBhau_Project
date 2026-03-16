const http = require('http');

async function testFlow() {
    const loginData = JSON.stringify({
        email: 'admin@carmod.com',
        password: 'admin123'
    });

    console.log('Logging in...');
    const loginRes = await new Promise((resolve, reject) => {
        const req = http.request({
            hostname: '127.0.0.1',
            port: 5050,
            path: '/api/auth/login',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': loginData.length
            }
        }, (res) => {
            let body = '';
            res.on('data', chunk => body += chunk);
            res.on('end', () => resolve({ statusCode: res.statusCode, body: JSON.parse(body) }));
        });
        req.on('error', reject);
        req.write(loginData);
        req.end();
    });

    console.log('Login Status:', loginRes.statusCode);
    if (!loginRes.body.token) {
        console.error('Login failed:', loginRes.body);
        return;
    }

    const token = loginRes.body.token;
    console.log('Fetching jobs...');
    const jobsRes = await new Promise((resolve, reject) => {
        const req = http.request({
            hostname: '127.0.0.1',
            port: 5050,
            path: '/api/jobs',
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        }, (res) => {
            let body = '';
            res.on('data', chunk => body += chunk);
            res.on('end', () => resolve({ statusCode: res.statusCode, body }));
        });
        req.on('error', reject);
        req.end();
    });

    console.log('Jobs Status:', jobsRes.statusCode);
    console.log('Jobs Body:', jobsRes.body);
}

testFlow().catch(console.error);
