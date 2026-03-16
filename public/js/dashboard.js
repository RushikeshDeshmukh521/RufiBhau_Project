const token = sessionStorage.getItem('token');
const currentUserRole = sessionStorage.getItem('role');
const userName = sessionStorage.getItem('name');

if (!token) window.location.href = 'index.html';

document.getElementById('userNameDisplay').textContent = userName || 'User';
document.getElementById('roleBadge').textContent = currentUserRole || '...';

const navLinks = {
    employee: [
        { name: 'My Jobs', icon: 'fa-car', section: 'jobs' },
        { name: 'Completed Tasks', icon: 'fa-check-double', section: 'completed-jobs' },
        { name: 'Daily Logs', icon: 'fa-clipboard-list', section: 'logs' },
        { name: 'Performance', icon: 'fa-star', section: 'performance' },
        { name: 'My Payouts', icon: 'fa-money-bill-wave', section: 'payments' }
    ],
    admin: [
        { name: 'Employee Mgmt', icon: 'fa-users', section: 'manage-users' },
        { name: 'Assign Jobs', icon: 'fa-tasks', section: 'assign-jobs' },
        { name: 'Rate Employees', icon: 'fa-user-check', section: 'rate-employees' },
        { name: 'Approve Reviews', icon: 'fa-thumbs-up', section: 'approve-reviews' },
        { name: 'Payroll', icon: 'fa-monetization-on', section: 'admin-payroll' },
        { name: 'Job Overview', icon: 'fa-layer-group', section: 'jobs' },
        { name: 'Completed Tasks', icon: 'fa-check-circle', section: 'completed-jobs' }
    ]
};

function renderSidebar() {
    const container = document.getElementById('navLinks');
    const links = navLinks[currentUserRole] || [];
    container.innerHTML = links.map(link => `
        <button onclick="loadSection('${link.section}')" class="w-full flex items-center space-x-3 p-3 sidebar-link text-slate-400" id="nav-${link.section}">
            <i class="fas ${link.icon}"></i>
            <span>${link.name}</span>
        </button>
    `).join('');
}

async function loadSection(section) {
    // Explicit guard: Ensure the section is allowed for this role
    const allowedLinks = navLinks[currentUserRole] || [];
    const isAllowed = allowedLinks.some(l => l.section === section);

    if (!isAllowed) {
        console.warn(`Unauthorized access attempt to section: ${section}`);
        return loadSection('jobs'); // Default back to jobs
    }

    document.getElementById('sectionTitle').textContent = section.replace('-', ' ');
    document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active', 'text-amber-500'));
    document.getElementById(`nav-${section}`)?.classList.add('active', 'text-amber-500');

    const contentArea = document.getElementById('contentArea');
    contentArea.innerHTML = '<div class="flex items-center justify-center h-64"><div class="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-500"></div></div>';

    switch (section) {
        case 'jobs':
            await renderJobs();
            break;
        case 'completed-jobs':
            await renderCompletedJobs();
            break;
        case 'logs':
            renderLogsForm();
            break;
        case 'performance':
            await renderMyPerformance();
            break;
        case 'payments':
            await renderPaymentHistory();
            break;
        case 'assign-jobs':
            await renderAssignJobForm();
            break;
        case 'rate-employees':
            await renderRateEmployeeForm();
            break;
        case 'manage-users':
            await renderUserManagement();
            break;
        case 'approve-reviews':
            await renderApproveReviews();
            break;
        case 'admin-payroll':
            await renderAdminPayroll();
            break;
    }
}

// --- Component Renderers ---

async function fetchAPI(endpoint, method = 'GET', body = null) {
    const options = {
        method,
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        }
    };
    if (body) options.body = JSON.stringify(body);
    const res = await fetch(`/api${endpoint}`, options);
    if (res.status === 401 || res.status === 403) logout();
    return res.json();
}

async function renderJobs() {
    let jobs = await fetchAPI('/jobs');
    // Filter out completed jobs for the main "Work Orders/Job Overview" view
    jobs = jobs.filter(j => j.status !== 'completed');

    const contentArea = document.getElementById('contentArea');
    contentArea.innerHTML = `
        <div class="flex justify-between items-center mb-6">
            <p class="text-slate-400 text-sm">List of all active work orders and car modifications.</p>
            <div class="flex items-center space-x-4">
                ${currentUserRole === 'admin' ? `
                    <button onclick="loadSection('assign-jobs')" class="btn-primary text-[10px] px-3 py-1.5 rounded flex items-center">
                        <i class="fas fa-plus mr-1"></i> New Job
                    </button>
                ` : ''}
                <button onclick="renderJobs()" class="text-amber-500 text-xs hover:underline flex items-center">
                    <i class="fas fa-sync-alt mr-1"></i> Refresh
                </button>
            </div>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            ${jobs.map(job => `
                <div class="industrial-card p-6 glass hover:border-amber-500/50 transition-colors">
                    <div class="flex justify-between items-start mb-4">
                        <h3 class="text-xl font-bold text-amber-500">${job.car_model}</h3>
                        <span class="text-[10px] px-2 py-0.5 rounded-full border border-slate-500 text-slate-400 uppercase font-bold">${job.status}</span>
                    </div>
                    <p class="text-slate-300 text-sm mb-3">${job.modification_type}</p>
                    <div class="space-y-1 text-[10px] text-slate-500 mb-5 border-t border-slate-800 pt-3">
                        <div class="flex items-center"><i class="fas fa-user-gear w-4"></i> ${job.assignee_name || 'Unassigned'}</div>
                        <div class="flex items-center"><i class="fas fa-calendar-alt w-4"></i> ${new Date(job.created_at).toLocaleDateString()}</div>
                    </div>
                    ${currentUserRole === 'employee' ? `
                        <div class="flex gap-2">
                            <button onclick="markJobComplete(${job.id})" class="flex-1 btn-primary bg-green-600 hover:bg-green-700 text-[10px] py-2 rounded">COMPLETE</button>
                            <button onclick="openLogModal(${job.id})" class="flex-1 btn-primary text-[10px] py-2 rounded">LOG HOURS</button>
                        </div>
                    ` : ''}
                </div>
            `).join('')}
            ${jobs.length === 0 ? '<p class="col-span-full text-center text-slate-500 py-12">No jobs found in the system.</p>' : ''}
        </div>
    `;
}

async function markJobComplete(id) {
    if (!confirm('Are you sure you want to mark this job as completed?')) return;
    try {
        const response = await fetch(`/api/jobs/${id}/complete`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${sessionStorage.getItem('token')}`,
                'Content-Type': 'application/json'
            }
        });
        if (response.ok) {
            alert('Job marked as completed!');
            renderJobs();
        } else {
            const data = await response.json();
            alert(data.message || 'Action failed');
        }
    } catch (err) {
        alert('Server unreachable');
    }
}

async function renderCompletedJobs() {
    let jobs = await fetchAPI('/jobs');
    jobs = jobs.filter(j => j.status === 'completed');

    const contentArea = document.getElementById('contentArea');
    contentArea.innerHTML = `
        <div class="flex justify-between items-center mb-6">
            <p class="text-slate-400 text-sm">History of finished modifications and repairs.</p>
            <button onclick="renderCompletedJobs()" class="text-amber-500 text-xs hover:underline flex items-center">
                <i class="fas fa-sync-alt mr-1"></i> Refresh
            </button>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            ${jobs.map(job => `
                <div class="industrial-card p-6 glass border-green-900/30">
                    <div class="flex justify-between items-start mb-4">
                        <h3 class="text-xl font-bold text-green-500">${job.car_model}</h3>
                        <span class="text-[10px] px-2 py-0.5 rounded-full bg-green-900/40 text-green-400 uppercase font-bold">FINISHED</span>
                    </div>
                    <p class="text-slate-300 text-sm mb-3">${job.modification_type}</p>
                    <div class="space-y-1 text-[10px] text-slate-500 border-t border-slate-800 pt-3">
                        <div class="flex items-center"><i class="fas fa-user-check w-4"></i> ${job.assignee_name || 'Unassigned'}</div>
                        <div class="flex items-center"><i class="fas fa-calendar-check w-4"></i> Finished on: ${new Date(job.created_at).toLocaleDateString()}</div>
                    </div>
                </div>
            `).join('')}
            ${jobs.length === 0 ? '<p class="col-span-full text-center text-slate-500 py-12">No completed tasks yet.</p>' : ''}
        </div>
    `;
}

function renderLogsForm() {
    const contentArea = document.getElementById('contentArea');
    contentArea.innerHTML = `
        <div class="industrial-card p-8 max-w-2xl mx-auto glass">
            <form onsubmit="submitLog(event)" class="space-y-4">
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm mb-1">Job ID</label>
                        <input type="number" id="logJobId" class="w-full p-2.5 input-field rounded" required>
                    </div>
                    <div>
                        <label class="block text-sm mb-1">Hours Worked</label>
                        <input type="number" step="0.5" id="logHours" class="w-full p-2.5 input-field rounded" required>
                    </div>
                </div>
                <div>
                    <label class="block text-sm mb-1">Date</label>
                    <input type="date" id="logDate" class="w-full p-2.5 input-field rounded" required>
                </div>
                <div>
                    <label class="block text-sm mb-1">Work Description</label>
                    <textarea id="logDesc" class="w-full p-2.5 input-field rounded h-32" required></textarea>
                </div>
                <button type="submit" class="w-full btn-primary py-2.5 rounded">Submit Daily Log</button>
            </form>
        </div>
    `;
}

async function submitLog(e) {
    e.preventDefault();
    const result = await fetchAPI('/logs', 'POST', {
        job_id: document.getElementById('logJobId').value,
        hours_worked: document.getElementById('logHours').value,
        date: document.getElementById('logDate').value,
        description: document.getElementById('logDesc').value
    });
    alert(result.message);
    loadSection('jobs');
}

async function renderAssignJobForm() {
    const employees = await fetchAPI('/users/employees');
    const contentArea = document.getElementById('contentArea');
    contentArea.innerHTML = `
        <div class="industrial-card p-8 max-w-2xl mx-auto glass">
            <form onsubmit="assignJob(event)" class="space-y-4">
                <div>
                    <label class="block text-sm mb-1">Car Model</label>
                    <input type="text" id="jobCar" class="w-full p-2.5 input-field rounded" placeholder="e.g. Nissan GTR" required>
                </div>
                <div>
                    <label class="block text-sm mb-1">Mod Type</label>
                    <input type="text" id="jobType" class="w-full p-2.5 input-field rounded" placeholder="e.g. Engine Swap" required>
                </div>
                <div>
                    <label class="block text-sm mb-1">Assign To</label>
                    <select id="jobAssignee" class="w-full p-2.5 input-field rounded bg-slate-900">
                        ${employees.map(e => `<option value="${e.id}">${e.name} (${e.email})</option>`).join('')}
                    </select>
                </div>
                <button type="submit" class="w-full btn-primary py-2.5 rounded">Create Job</button>
            </form>
        </div>
    `;
}

async function assignJob(e) {
    e.preventDefault();
    const result = await fetchAPI('/jobs', 'POST', {
        car_model: document.getElementById('jobCar').value,
        modification_type: document.getElementById('jobType').value,
        assigned_to: document.getElementById('jobAssignee').value
    });
    alert(result.message);
    loadSection('jobs');
}

async function renderRateEmployeeForm() {
    const employees = await fetchAPI('/users/employees');
    const contentArea = document.getElementById('contentArea');
    contentArea.innerHTML = `
        <div class="industrial-card p-8 max-w-2xl mx-auto glass">
            <form onsubmit="submitRating(event)" class="space-y-4">
                <div>
                    <label class="block text-sm mb-1">Select Employee</label>
                    <select id="rateEmployeeId" class="w-full p-2.5 input-field rounded bg-slate-900">
                        ${employees.map(e => `<option value="${e.id}">${e.name}</option>`).join('')}
                    </select>
                </div>
                <div>
                    <label class="block text-sm mb-1">Rating (1-5 Stars)</label>
                    <input type="number" id="rateStars" min="1" max="5" class="w-full p-2.5 input-field rounded" required>
                </div>
                <div>
                    <label class="block text-sm mb-1">Remarks</label>
                    <textarea id="rateRemarks" class="w-full p-2.5 input-field rounded h-32" required></textarea>
                </div>
                <button type="submit" class="w-full btn-primary py-2.5 rounded">Submit Review</button>
            </form>
        </div>
    `;
}

async function submitRating(e) {
    e.preventDefault();
    const result = await fetchAPI('/performance', 'POST', {
        employee_id: document.getElementById('rateEmployeeId').value,
        rating: document.getElementById('rateStars').value,
        remarks: document.getElementById('rateRemarks').value
    });
    alert(result.message);
}

async function renderAdminPayroll() {
    const employees = await fetchAPI('/users/employees');
    const contentArea = document.getElementById('contentArea');
    contentArea.innerHTML = `
        <div class="industrial-card p-8 max-w-2xl mx-auto glass">
            <form onsubmit="processPayroll(event)" class="space-y-4">
                <div>
                    <label class="block text-sm mb-1">Employee</label>
                    <select id="payEmployeeId" class="w-full p-2.5 input-field rounded bg-slate-900">
                        ${employees.map(e => `<option value="${e.id}">${e.name}</option>`).join('')}
                    </select>
                </div>
                <div>
                    <label class="block text-sm mb-1">Amount ($)</label>
                    <input type="number" id="payAmount" class="w-full p-2.5 input-field rounded" required>
                </div>
                <div>
                    <label class="block text-sm mb-1">Payment Method</label>
                    <select id="payMethod" class="w-full p-2.5 input-field rounded bg-slate-900">
                        <option value="bank">Bank Transfer</option>
                        <option value="cash">Cash</option>
                    </select>
                </div>
                <div>
                    <label class="block text-sm mb-1">Date</label>
                    <input type="date" id="payDate" class="w-full p-2.5 input-field rounded" required>
                </div>
                <button type="submit" class="w-full btn-primary py-2.5 rounded">Process Payout</button>
            </form>
        </div>
    `;
}

async function processPayroll(e) {
    e.preventDefault();
    const result = await fetchAPI('/payments', 'POST', {
        employee_id: document.getElementById('payEmployeeId').value,
        amount: document.getElementById('payAmount').value,
        method: document.getElementById('payMethod').value,
        date: document.getElementById('payDate').value
    });
    alert(result.message);
}

async function renderMyPerformance() {
    const reviews = await fetchAPI('/performance/my');
    const contentArea = document.getElementById('contentArea');
    contentArea.innerHTML = `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            ${reviews.map(rev => `
                <div class="industrial-card p-6 glass">
                    <div class="flex items-center space-x-2 text-amber-500 mb-2">
                        ${Array(rev.rating).fill('<i class="fas fa-star text-sm"></i>').join('')}
                    </div>
                    <p class="text-slate-300 italic mb-4">"${rev.remarks}"</p>
                    <div class="text-[10px] text-slate-500">Date: ${new Date(rev.created_at).toLocaleDateString()}</div>
                </div>
            `).join('')}
            ${reviews.length === 0 ? '<p class="col-span-full text-center text-slate-500 py-12">No approved reviews yet.</p>' : ''}
        </div>
    `;
}

async function renderPaymentHistory() {
    const payments = await fetchAPI('/payments/history');
    const contentArea = document.getElementById('contentArea');
    contentArea.innerHTML = `
        <div class="industrial-card overflow-hidden glass">
            <table class="w-full text-left">
                <thead class="bg-slate-900/50 text-slate-400 text-xs uppercase">
                    <tr>
                        <th class="p-4">Date</th>
                        <th class="p-4">Amount</th>
                        <th class="p-4">Method</th>
                        <th class="p-4">Status</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-800">
                    ${payments.map(p => `
                        <tr class="text-sm">
                            <td class="p-4">${new Date(p.date).toLocaleDateString()}</td>
                            <td class="p-4 text-amber-500 font-bold">$${p.amount}</td>
                            <td class="p-4 capitalize">${p.method}</td>
                            <td class="p-4"><span class="px-2 py-0.5 rounded-full bg-green-500/10 text-green-500 text-[10px] uppercase font-bold">${p.status}</span></td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
            ${payments.length === 0 ? '<p class="text-center text-slate-500 py-8">No payment records found.</p>' : ''}
        </div>
    `;
}

async function renderApproveReviews() {
    const reviews = await fetchAPI('/performance/pending'); // Need to add this endpoint
    const contentArea = document.getElementById('contentArea');
    contentArea.innerHTML = `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            ${reviews.map(rev => `
                <div class="industrial-card p-6 glass">
                    <div class="flex justify-between items-start mb-2">
                        <div class="text-sm font-bold text-amber-500">Employee ID: ${rev.employee_id}</div>
                        <div class="text-amber-500">
                            ${Array(rev.rating).fill('<i class="fas fa-star text-xs"></i>').join('')}
                        </div>
                    </div>
                    <p class="text-slate-300 text-sm mb-4 italic">"${rev.remarks}"</p>
                    <button onclick="approveReview(${rev.id})" class="w-full btn-primary py-2 text-xs rounded">APPROVE & PUBLISH</button>
                </div>
            `).join('')}
            ${reviews.length === 0 ? '<p class="col-span-full text-center text-slate-500 py-12">No pending reviews to approve.</p>' : ''}
        </div>
    `;
}

async function approveReview(id) {
    const result = await fetchAPI(`/performance/${id}/approve`, 'PATCH');
    alert(result.message);
    loadSection('approve-reviews');
}

async function renderUserManagement() {
    const users = await fetchAPI('/users/all'); // Need to add this endpoint
    const contentArea = document.getElementById('contentArea');
    contentArea.innerHTML = `
        <div class="industrial-card overflow-hidden glass">
            <table class="w-full text-left">
                <thead class="bg-slate-900/50 text-slate-400 text-xs uppercase">
                    <tr>
                        <th class="p-4">Name</th>
                        <th class="p-4">Email</th>
                        <th class="p-4">Role</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-800">
                    ${users.map(u => `
                        <tr class="text-sm">
                            <td class="p-4 font-semibold text-slate-200">${u.name}</td>
                            <td class="p-4">${u.email}</td>
                            <td class="p-4"><span class="px-2 py-0.5 rounded-full bg-slate-700 text-slate-300 text-[10px] uppercase font-bold">${u.role}</span></td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

function openLogModal(jobId) {
    loadSection('logs');
    setTimeout(() => {
        document.getElementById('logJobId').value = jobId;
    }, 100);
}

// Initializing
renderSidebar();
loadSection('jobs');

// Auto-refresh jobs every 30 seconds for "lively" updates
setInterval(() => {
    const sectionTitle = document.getElementById('sectionTitle').textContent.toLowerCase();
    if (sectionTitle.includes('job') || sectionTitle.includes('order')) {
        renderJobs();
    }
}, 30000);

function logout() {
    sessionStorage.clear();
    window.location.href = 'index.html';
}
