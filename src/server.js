require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const { requireLogin, requireRole } = require('./middleware/authMiddleware');

const authController = require('./controllers/authController');
const adminController = require('./controllers/adminController');
const lecturerController = require('./controllers/lecturerController');
const studentController = require('./controllers/studentController');

const app = express();
const PORT = process.env.PORT || 3000;

// Body Parser Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session Configuration
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'qrcode_attendance_default_secret_key_123',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false, // Set to true if running over HTTPS
      maxAge: 24 * 60 * 60 * 1000 // 1 day
    }
  })
);

// Protected HTML Routes (Redirect unauthorized users before serving the pages)
app.get('/admin.html', requireRole(['admin']), (req, res) => {
  res.sendFile(path.join(__dirname, '../public/admin.html'));
});

app.get('/lecturer.html', requireRole(['lecturer']), (req, res) => {
  res.sendFile(path.join(__dirname, '../public/lecturer.html'));
});

app.get('/student.html', requireRole(['student']), (req, res) => {
  res.sendFile(path.join(__dirname, '../public/student.html'));
});

// Serve public static files (index.html, css, js)
// Note: We place this after the protected routes so static serving doesn't bypass our middleware for dashboards
app.use(express.static(path.join(__dirname, '../public')));

// Fallback for root route
app.get('/', (req, res) => {
  if (req.session && req.session.user) {
    const role = req.session.user.role;
    if (role === 'admin') return res.redirect('/admin.html');
    if (role === 'lecturer') return res.redirect('/lecturer.html');
    if (role === 'student') return res.redirect('/student.html');
  }
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// ==========================================
// API ROUTES
// ==========================================

// Authentication API
app.post('/api/auth/login', authController.login);
app.post('/api/auth/logout', authController.logout);
app.get('/api/auth/profile', authController.getProfile);

// Admin APIs (Super Admin Role Only)
app.get('/api/admin/stats', requireRole(['admin']), adminController.getDashboardStats);
app.get('/api/admin/users', requireRole(['admin']), adminController.getUsers);
app.post('/api/admin/users', requireRole(['admin']), adminController.createUser);
app.put('/api/admin/users/:id', requireRole(['admin']), adminController.updateUser);
app.delete('/api/admin/users/:id', requireRole(['admin']), adminController.deleteUser);

// Lecturer APIs (Lecturer Role Only)
app.get('/api/lecturer/courses', requireRole(['lecturer']), lecturerController.getCourses);
app.post('/api/lecturer/courses', requireRole(['lecturer']), lecturerController.createCourse);
app.post('/api/lecturer/generate-qr', requireRole(['lecturer']), lecturerController.generateQR);
app.get('/api/lecturer/sessions', requireRole(['lecturer']), lecturerController.getSessions);
app.post('/api/lecturer/sessions/toggle', requireRole(['lecturer']), lecturerController.toggleSession);
app.get('/api/lecturer/sessions/:session_id/attendance', requireRole(['lecturer']), lecturerController.getSessionAttendance);

// Student APIs (Student Role Only)
app.post('/api/student/scan', requireRole(['student']), studentController.scanQR);
app.get('/api/student/history', requireRole(['student']), studentController.getAttendanceHistory);

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.stack);
  res.status(500).json({ success: false, error: 'Internal Server Error' });
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
