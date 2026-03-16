const API_URL = '/api/auth';

document.getElementById('adminLoginForm')?.addEventListener('submit', async (e) => {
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
            // Verify role is actually admin
            if (data.role !== 'admin') {
                showMessage('Unauthorized: Admin access only', 'error');
                return;
            }
            
            sessionStorage.setItem('token', data.token);
            sessionStorage.setItem('role', data.role);
            sessionStorage.setItem('name', data.name);
            window.location.href = 'dashboard.html';
        } else {
            showMessage(data.message || 'Login failed', 'error');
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
    
    // Add subtle shake animation for errors
    if(type === 'error') {
        const formObj = document.querySelector('.industrial-card');
        formObj.classList.add('animate-shake');
        setTimeout(() => formObj.classList.remove('animate-shake'), 500);
    }
}
