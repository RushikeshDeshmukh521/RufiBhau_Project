const http = require('http');

async function register(name, email, password, role) {
    const data = JSON.stringify({ name, email, password, role });
    console.log(`Registering ${email}...`);
    return new Promise((resolve, reject) => {
        const req = http.request({
            hostname: '127.0.0.1',
            port: 5050,
            path: '/api/auth/register',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': data.length
            }
        }, (res) => {
            let body = '';
            res.on('data', chunk => body += chunk);
            res.on('end', () => resolve({ statusCode: res.statusCode, body }));
        });
        req.on('error', reject);
        req.write(data);
        req.end();
    });
}

async function run() {
    await register('Admin User', 'admin@carmod.com', 'admin123', 'admin');
    await register('John Employee', 'john@carmod.com', 'admin123', 'employee');
}

run().catch(console.error);
