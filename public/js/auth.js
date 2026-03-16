const API_URL = '/api/auth';

document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const messageDiv = document.getElementById('authMessage');

    try {
        const response = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();
        if (response.ok) {
            sessionStorage.setItem('token', data.token);
            sessionStorage.setItem('role', data.role);
            sessionStorage.setItem('name', data.name);
            window.location.href = 'dashboard.html';
        } else {
            showMessage(data.message, 'error');
        }
    } catch (err) {
        showMessage('Connection failed', 'error');
    }
});

document.getElementById('registerForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('regName').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPassword').value;
    const role = document.getElementById('regRole').value;

    try {
        const response = await fetch(`${API_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password, role })
        });

        const data = await response.json();
        if (response.ok) {
            showMessage('Registration successful! Please login.', 'success');
            setTimeout(() => switchTab('login'), 2000);
        } else {
            showMessage(data.error || data.message, 'error');
        }
    } catch (err) {
        showMessage('Connection failed', 'error');
    }
});

function showMessage(msg, type) {
    const div = document.getElementById('authMessage');
    div.textContent = msg;
    div.classList.remove('hidden', 'text-red-500', 'text-green-500');
    div.classList.add(type === 'error' ? 'text-red-500' : 'text-green-500');
}
