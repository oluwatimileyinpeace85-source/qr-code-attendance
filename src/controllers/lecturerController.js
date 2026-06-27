const db = require('../config/db');
const QRCode = require('qrcode');
const crypto = require('crypto');

// Get all courses created by the logged-in lecturer
async function getCourses(req, res) {
  const lecturerId = req.session.user.id;

  try {
    const [rows] = await db.query(
      'SELECT * FROM courses WHERE lecturer_id = ? ORDER BY created_at DESC',
      [lecturerId]
    );
    res.json({ success: true, courses: rows });
  } catch (error) {
    console.error('Error fetching lecturer courses:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

// Create a new course
async function createCourse(req, res) {
  const lecturerId = req.session.user.id;
  const { course_code, course_name, department, semester } = req.body;

  if (!course_code || !course_name) {
    return res.status(400).json({ success: false, error: 'Course code and name are required' });
  }

  try {
    // Check if course code is already registered
    const [existing] = await db.query('SELECT id FROM courses WHERE course_code = ?', [course_code]);
    if (existing.length > 0) {
      return res.status(400).json({ success: false, error: 'Course code is already registered' });
    }

    await db.query(
      'INSERT INTO courses (course_code, course_name, lecturer_id, department, semester) VALUES (?, ?, ?, ?, ?)',
      [course_code, course_name, lecturerId, department || null, semester || 'First Semester']
    );

    res.status(201).json({ success: true, message: 'Course created successfully' });
  } catch (error) {
    console.error('Error creating course:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

// Generate QR Code / Start Attendance Session
async function generateQR(req, res) {
  const lecturerId = req.session.user.id;
  const { course_id } = req.body;

  if (!course_id) {
    return res.status(400).json({ success: false, error: 'Course selection is required' });
  }

  try {
    // Verify course belongs to lecturer
    const [courseRows] = await db.query(
      'SELECT * FROM courses WHERE id = ? AND lecturer_id = ?',
      [course_id, lecturerId]
    );

    if (courseRows.length === 0) {
      return res.status(403).json({ success: false, error: 'Unauthorized: Course does not belong to you' });
    }

    const course = courseRows[0];
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    
    // Generate a unique secure token
    const token = crypto.randomBytes(32).toString('hex');

    // Create session in database
    const [result] = await db.query(
      'INSERT INTO sessions (course_id, session_date, token, is_active) VALUES (?, ?, ?, 1)',
      [course_id, today, token]
    );

    const sessionId = result.insertId;

    // Generate QR Code data URL containing the token
    const qrDataUrl = await QRCode.toDataURL(token, {
      errorCorrectionLevel: 'H',
      margin: 1,
      width: 400
    });

    res.json({
      success: true,
      session: {
        id: sessionId,
        course_code: course.course_code,
        course_name: course.course_name,
        date: today,
        token: token,
        qrCode: qrDataUrl
      }
    });
  } catch (error) {
    console.error('Error generating QR code:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

// Get all attendance sessions created by this lecturer
async function getSessions(req, res) {
  const lecturerId = req.session.user.id;

  try {
    const [rows] = await db.query(
      `SELECT s.id, s.session_date, s.token, s.is_active, s.created_at, 
              c.course_code, c.course_name, 
              (SELECT COUNT(*) FROM attendance WHERE session_id = s.id) as attendance_count 
       FROM sessions s 
       JOIN courses c ON s.course_id = c.id 
       WHERE c.lecturer_id = ? 
       ORDER BY s.created_at DESC`,
      [lecturerId]
    );
    res.json({ success: true, sessions: rows });
  } catch (error) {
    console.error('Error fetching sessions:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

// Toggle session active status (Open/Close attendance registration)
async function toggleSession(req, res) {
  const lecturerId = req.session.user.id;
  const { session_id, is_active } = req.body;

  if (session_id === undefined || is_active === undefined) {
    return res.status(400).json({ success: false, error: 'Session ID and active state are required' });
  }

  try {
    // Verify session belongs to one of the lecturer's courses
    const [sessionRows] = await db.query(
      `SELECT s.id FROM sessions s 
       JOIN courses c ON s.course_id = c.id 
       WHERE s.id = ? AND c.lecturer_id = ?`,
      [session_id, lecturerId]
    );

    if (sessionRows.length === 0) {
      return res.status(403).json({ success: false, error: 'Unauthorized: Session not found or does not belong to you' });
    }

    await db.query('UPDATE sessions SET is_active = ? WHERE id = ?', [is_active ? 1 : 0, session_id]);
    res.json({ success: true, message: `Session attendance ${is_active ? 'opened' : 'closed'} successfully` });
  } catch (error) {
    console.error('Error toggling session state:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

// Get attendance logs for a specific session
async function getSessionAttendance(req, res) {
  const lecturerId = req.session.user.id;
  const { session_id } = req.params;

  try {
    // Verify session belongs to lecturer
    const [sessionRows] = await db.query(
      `SELECT s.id, c.course_code, c.course_name, s.session_date 
       FROM sessions s 
       JOIN courses c ON s.course_id = c.id 
       WHERE s.id = ? AND c.lecturer_id = ?`,
      [session_id, lecturerId]
    );

    if (sessionRows.length === 0) {
      return res.status(403).json({ success: false, error: 'Unauthorized: Session not found or does not belong to you' });
    }

    const sessionInfo = sessionRows[0];

    const [attendanceRows] = await db.query(
      `SELECT u.username, u.email, u.department, u.matric_number, a.marked_at, a.latitude, a.longitude
       FROM attendance a 
       JOIN users u ON a.student_id = u.id 
       WHERE a.session_id = ? 
       ORDER BY a.marked_at ASC`,
      [session_id]
    );

    res.json({
      success: true,
      session: sessionInfo,
      attendance: attendanceRows
    });
  } catch (error) {
    console.error('Error fetching session attendance:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

module.exports = {
  getCourses,
  createCourse,
  generateQR,
  getSessions,
  toggleSession,
  getSessionAttendance
};
