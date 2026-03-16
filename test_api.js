const http = require('http');

const data = JSON.stringify({
    name: 'Test User',
    email: 'test' + Date.now() + '@carmod.com',
    password: 'password123',
    role: 'employee'
});

console.log('Starting request to 127.0.0.1:5050...');

const options = {
    hostname: '127.0.0.1',
    port: 5050,
    path: '/api/auth/register',
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length
    },
    timeout: 5000
};

const req = http.request(options, (res) => {
    console.log(`STATUS: ${res.statusCode}`);
    res.setEncoding('utf8');
    res.on('data', (chunk) => {
        console.log(`BODY: ${chunk}`);
    });
});

req.on('error', (e) => {
    console.error(`problem with request: ${e.message}`);
});

req.on('timeout', () => {
    console.error('Request timed out');
    req.destroy();
});

req.write(data);
req.end();
console.log('Request sent.');
