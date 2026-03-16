const express = require('express');
const mysql = require('mysql2');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const bodyParser = require('body-parser');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// Request Logger
app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
});

// Database Connection
const db = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
});

db.connect((err) => {
    if (err) {
        console.error('Error connecting to MySQL:', err);
        return;
    }
    console.log('Connected to MySQL Database');
});

// --- Authentication Middleware ---
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.sendStatus(401);

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) return res.sendStatus(403);
        req.user = user;
        next();
    });
};

const authorizeRole = (roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ message: 'Unauthorized access' });
        }
        next();
    };
};

// --- Auth Routes ---
app.post('/api/auth/register', async (req, res) => {
    const { name, email, password, role } = req.body;
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const query = 'INSERT INTO Users (name, email, password, role) VALUES (?, ?, ?, ?)';
        db.query(query, [name, email, hashedPassword, role], (err, results) => {
            if (err) {
                console.error('Registration Error:', err);
                return res.status(500).json({ error: err.message });
            }
            res.status(201).json({ message: 'User registered successfully' });
        });
    } catch (e) {
        res.status(500).json({ error: 'Server error' });
    }
});

app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    const query = 'SELECT * FROM Users WHERE email = ?';
    db.query(query, [email], async (err, results) => {
        if (err) {
            console.error('Login Query Error:', err);
            return res.status(500).json({ error: err.message });
        }
        if (results.length === 0) return res.status(400).json({ message: 'User not found' });

        const user = results[0];
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

        const token = jwt.sign({ id: user.id, role: user.role, name: user.name }, process.env.JWT_SECRET, { expiresIn: '1h' });
        res.json({ token, role: user.role, name: user.name });
    });
});

// --- Job Routes ---
app.get('/api/jobs', authenticateToken, (req, res) => {
    let query = 'SELECT Jobs.*, Users.name as assignee_name FROM Jobs LEFT JOIN Users ON Jobs.assigned_to = Users.id';
    let params = [];
    if (req.user.role === 'employee') {
        query += ' WHERE Jobs.assigned_to = ?';
        params.push(req.user.id);
    }
    db.query(query, params, (err, results) => {
        if (err) {
            console.error('Jobs Query Error:', err);
            return res.status(500).json({ error: err.message });
        }
        res.json(results);
    });
});

app.patch('/api/jobs/:id/complete', authenticateToken, (req, res) => {
    // Admins can complete any job; employees only their own
    let query = 'UPDATE Jobs SET status = "completed" WHERE id = ?';
    let params = [req.params.id];

    if (req.user.role === 'employee') {
        query += ' AND assigned_to = ?';
        params.push(req.user.id);
    }

    db.query(query, params, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.affectedRows === 0) return res.status(403).json({ message: 'Unauthorized or job not found' });
        res.json({ message: 'Job marked as completed' });
    });
});

app.post('/api/jobs', authenticateToken, authorizeRole(['admin', 'supervisor']), (req, res) => {
    const { car_model, modification_type, assigned_to } = req.body;
    const query = 'INSERT INTO Jobs (car_model, modification_type, assigned_to) VALUES (?, ?, ?)';
    db.query(query, [car_model, modification_type, assigned_to], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.status(201).json({ message: 'Job created and assigned' });
    });
});

// --- Daily Log Routes ---
app.post('/api/logs', authenticateToken, (req, res) => {
    const { job_id, hours_worked, date, description } = req.body;
    const query = 'INSERT INTO DailyLogs (job_id, user_id, hours_worked, date, description) VALUES (?, ?, ?, ?, ?)';
    db.query(query, [job_id, req.user.id, hours_worked, date, description], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.status(201).json({ message: 'Log submitted successfully' });
    });
});

// --- Performance Routes ---
app.post('/api/performance', authenticateToken, authorizeRole(['admin', 'supervisor']), (req, res) => {
    const { employee_id, rating, remarks } = req.body;
    const query = 'INSERT INTO Performance (employee_id, supervisor_id, rating, remarks) VALUES (?, ?, ?, ?)';
    db.query(query, [employee_id, req.user.id, rating, remarks], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.status(201).json({ message: 'Performance rating submitted' });
    });
});

app.patch('/api/performance/:id/approve', authenticateToken, authorizeRole(['admin']), (req, res) => {
    const query = 'UPDATE Performance SET admin_approval = TRUE WHERE id = ?';
    db.query(query, [req.params.id], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Performance review approved' });
    });
});

app.get('/api/performance/pending', authenticateToken, authorizeRole(['admin']), (req, res) => {
    const query = 'SELECT * FROM Performance WHERE admin_approval = FALSE';
    db.query(query, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

app.get('/api/performance/my', authenticateToken, (req, res) => {
    const query = 'SELECT * FROM Performance WHERE employee_id = ? AND admin_approval = TRUE';
    db.query(query, [req.user.id], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// --- Payment Routes ---
app.post('/api/payments', authenticateToken, authorizeRole(['admin']), (req, res) => {
    const { employee_id, amount, method, date } = req.body;
    const query = 'INSERT INTO Payments (employee_id, amount, method, status, date) VALUES (?, ?, ?, "completed", ?)';
    db.query(query, [employee_id, amount, method, date], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.status(201).json({ message: 'Payment processed successfully' });
    });
});

app.get('/api/payments/history', authenticateToken, (req, res) => {
    let query = 'SELECT * FROM Payments';
    let params = [];
    if (req.user.role === 'employee') {
        query += ' WHERE employee_id = ?';
        params.push(req.user.id);
    }
    db.query(query, params, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// --- User Management ---
app.get('/api/users/employees', authenticateToken, authorizeRole(['admin', 'supervisor']), (req, res) => {
    const query = 'SELECT id, name, email FROM Users WHERE role = "employee"';
    db.query(query, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

app.get('/api/users/all', authenticateToken, authorizeRole(['admin']), (req, res) => {
    const query = 'SELECT id, name, email, role FROM Users';
    db.query(query, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
