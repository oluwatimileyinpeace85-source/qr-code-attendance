const db = require('../config/db');

// Mark attendance by scanning/submitting QR code token (with GPS)
async function scanQR(req, res) {
  const studentId = req.session.user.id;
  const { token, latitude, longitude } = req.body;

  if (!token) {
    return res.status(400).json({ success: false, error: 'QR Code token is required' });
  }

  try {
    // Find session and related course details
    const [sessionRows] = await db.query(
      `SELECT s.id as session_id, s.is_active, c.course_code, c.course_name, u.username as lecturer_name 
       FROM sessions s
       JOIN courses c ON s.course_id = c.id
       JOIN users u ON c.lecturer_id = u.id
       WHERE s.token = ?`,
      [token]
    );

    if (sessionRows.length === 0) {
      return res.status(404).json({ success: false, error: 'Invalid QR Code or session does not exist' });
    }

    const session = sessionRows[0];

    // Check if session is active
    if (!session.is_active) {
      return res.status(400).json({ 
        success: false, 
        error: `Attendance window for ${session.course_code} - ${session.course_name} is closed` 
      });
    }

    // Check if student already registered attendance for this session
    const [existing] = await db.query(
      'SELECT id FROM attendance WHERE session_id = ? AND student_id = ?',
      [session.session_id, studentId]
    );

    if (existing.length > 0) {
      return res.status(400).json({ 
        success: false, 
        error: `You have already marked your attendance for ${session.course_code}` 
      });
    }

    // Mark attendance with GPS
    await db.query(
      'INSERT INTO attendance (session_id, student_id, latitude, longitude) VALUES (?, ?, ?, ?)',
      [session.session_id, studentId, latitude || null, longitude || null]
    );

    res.json({
      success: true,
      message: 'Attendance marked successfully!',
      course: {
        code: session.course_code,
        name: session.course_name,
        lecturer: session.lecturer_name
      },
      location: latitude && longitude ? { latitude, longitude } : null
    });

  } catch (error) {
    console.error('Error marking student attendance:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

// Get attendance history for the logged-in student
async function getAttendanceHistory(req, res) {
  const studentId = req.session.user.id;

  try {
    const [rows] = await db.query(
      `SELECT a.id, a.marked_at, a.latitude, a.longitude,
              c.course_code, c.course_name, c.semester, c.department,
              u.username as lecturer_name 
       FROM attendance a
       JOIN sessions s ON a.session_id = s.id
       JOIN courses c ON s.course_id = c.id
       JOIN users u ON c.lecturer_id = u.id
       WHERE a.student_id = ?
       ORDER BY a.marked_at DESC`,
      [studentId]
    );

    res.json({ success: true, history: rows });
  } catch (error) {
    console.error('Error fetching student attendance history:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

module.exports = {
  scanQR,
  getAttendanceHistory
};
