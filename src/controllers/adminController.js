const db = require('../config/db');
const bcrypt = require('bcryptjs');

// Get Dashboard Statistics
async function getDashboardStats(req, res) {
  try {
    const [lecturerCount] = await db.query('SELECT COUNT(*) as count FROM users WHERE role = "lecturer"');
    const [studentCount] = await db.query('SELECT COUNT(*) as count FROM users WHERE role = "student"');
    const [courseCount] = await db.query('SELECT COUNT(*) as count FROM courses');
    const [attendanceCount] = await db.query('SELECT COUNT(*) as count FROM attendance');
    const [sessionCount] = await db.query('SELECT COUNT(*) as count FROM sessions WHERE is_active = 1');
    const [deptCount] = await db.query('SELECT COUNT(DISTINCT department) as count FROM users WHERE department IS NOT NULL AND department != ""');

    res.json({
      success: true,
      stats: {
        lecturers: lecturerCount[0].count,
        students: studentCount[0].count,
        courses: courseCount[0].count,
        attendanceRecords: attendanceCount[0].count,
        activeSessions: sessionCount[0].count,
        departments: deptCount[0].count
      }
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

// Get All Users (Lecturers & Students)
async function getUsers(req, res) {
  try {
    const [rows] = await db.query(
      'SELECT id, username, email, role, department, matric_number, created_at FROM users WHERE role != "admin" ORDER BY created_at DESC'
    );
    res.json({ success: true, users: rows });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

// Create New User (Admin, Lecturer, or Student)
async function createUser(req, res) {
  const { username, email, password, role, department, matric_number } = req.body;

  if (!username || !email || !password || !role) {
    return res.status(400).json({ success: false, error: 'All fields are required' });
  }

  if (!['lecturer', 'student'].includes(role)) {
    return res.status(400).json({ success: false, error: 'Invalid role specified' });
  }

  try {
    const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(400).json({ success: false, error: 'Email is already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await db.query(
      'INSERT INTO users (username, email, password, role, department, matric_number) VALUES (?, ?, ?, ?, ?, ?)',
      [username, email, hashedPassword, role, department || null, matric_number || null]
    );

    res.status(201).json({ success: true, message: `User ${username} created successfully as ${role}` });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

// Update User details
async function updateUser(req, res) {
  const { id } = req.params;
  const { username, email, role, password, department, matric_number } = req.body;

  if (!username || !email || !role) {
    return res.status(400).json({ success: false, error: 'Username, email, and role are required' });
  }

  try {
    const [existing] = await db.query('SELECT id FROM users WHERE email = ? AND id != ?', [email, id]);
    if (existing.length > 0) {
      return res.status(400).json({ success: false, error: 'Email is already in use by another user' });
    }

    if (password && password.trim() !== '') {
      const hashedPassword = await bcrypt.hash(password, 10);
      await db.query(
        'UPDATE users SET username = ?, email = ?, role = ?, password = ?, department = ?, matric_number = ? WHERE id = ?',
        [username, email, role, hashedPassword, department || null, matric_number || null, id]
      );
    } else {
      await db.query(
        'UPDATE users SET username = ?, email = ?, role = ?, department = ?, matric_number = ? WHERE id = ?',
        [username, email, role, department || null, matric_number || null, id]
      );
    }

    res.json({ success: true, message: 'User updated successfully' });
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

// Delete User
async function deleteUser(req, res) {
  const { id } = req.params;

  try {
    const [user] = await db.query('SELECT role FROM users WHERE id = ?', [id]);
    if (user.length === 0) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    if (user[0].role === 'admin') {
      return res.status(400).json({ success: false, error: 'Cannot delete the admin account' });
    }

    await db.query('DELETE FROM users WHERE id = ?', [id]);
    res.json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

// Get Attendance Overview (per student, grouped by course/department/semester)
async function getAttendanceOverview(req, res) {
  try {
    const { department, semester } = req.query;

    let whereClause = '';
    let params = [];

    const conditions = [];
    if (department) {
      conditions.push('u.department = ?');
      params.push(department);
    }
    if (semester) {
      conditions.push('c.semester = ?');
      params.push(semester);
    }
    if (conditions.length > 0) {
      whereClause = 'WHERE ' + conditions.join(' AND ');
    }

    const [rows] = await db.query(
      `SELECT 
        u.id as student_id,
        u.username as student_name,
        u.email,
        u.department,
        u.matric_number,
        c.course_code,
        c.course_name,
        c.semester,
        c.department as course_department,
        COUNT(a.id) as total_attended,
        (SELECT COUNT(*) FROM sessions s2 JOIN courses c2 ON s2.course_id = c2.id WHERE c2.id = c.id) as total_sessions,
        MAX(a.marked_at) as last_attendance,
        a.latitude,
        a.longitude
       FROM users u
       LEFT JOIN attendance a ON u.id = a.student_id
       LEFT JOIN sessions s ON a.session_id = s.id
       LEFT JOIN courses c ON s.course_id = c.id
       ${whereClause}
       AND u.role = 'student'
       GROUP BY u.id, c.id
       ORDER BY u.username, c.course_code`,
      params
    );

    // Get list of departments and semesters for filter dropdowns
    const [departments] = await db.query(
      'SELECT DISTINCT department FROM users WHERE department IS NOT NULL AND department != "" ORDER BY department'
    );
    const [semesters] = await db.query(
      'SELECT DISTINCT semester FROM courses WHERE semester IS NOT NULL ORDER BY semester'
    );

    res.json({ 
      success: true, 
      overview: rows,
      departments: departments.map(d => d.department),
      semesters: semesters.map(s => s.semester)
    });
  } catch (error) {
    console.error('Error fetching attendance overview:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

// Get list of departments
async function getDepartments(req, res) {
  try {
    const [rows] = await db.query(
      'SELECT DISTINCT department FROM users WHERE department IS NOT NULL AND department != "" ORDER BY department'
    );
    res.json({ success: true, departments: rows.map(r => r.department) });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

module.exports = {
  getDashboardStats,
  getUsers,
  createUser,
  updateUser,
  deleteUser,
  getAttendanceOverview,
  getDepartments
};
