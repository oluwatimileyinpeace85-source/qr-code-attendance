// Lecturer Dashboard Scripts

let currentUser = null;
let activePollInterval = null;
let currentActiveSession = null;
let currentAttendanceSheet = []; // Cache for CSV exporting

// Helper: Show Toast Notification
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  let icon = '';
  if (type === 'success') {
    icon = '<svg style="width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"></polyline></svg>';
  } else {
    icon = '<svg style="width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>';
  }

  toast.innerHTML = `
    ${icon}
    <span>${message}</span>
  `;

  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    toast.style.transition = 'all 0.4s ease';
    setTimeout(() => toast.remove(), 400);
  }, 3500);
}

// Check authorization and fetch initial data
document.addEventListener('DOMContentLoaded', async () => {
  try {
    const res = await fetch('/api/auth/profile');
    const data = await res.json();
    if (!data.success || data.user.role !== 'lecturer') {
      window.location.href = '/index.html';
      return;
    }
    
    currentUser = data.user;
    setupHeaderProfile();
    loadCourses();
    loadSessionsTable();
  } catch (err) {
    window.location.href = '/index.html';
  }

  // Create Course Form Submission
  document.getElementById('course-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const courseCode = document.getElementById('course-code').value.trim();
    const courseName = document.getElementById('course-name').value.trim();

    try {
      const res = await fetch('/api/lecturer/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ course_code: courseCode, course_name: courseName })
      });

      const data = await res.json();

      if (data.success) {
        showToast('Course registered successfully!', 'success');
        closeCreateCourseModal();
        loadCourses();
      } else {
        showToast(data.error || 'Failed to create course.', 'error');
      }
    } catch (err) {
      console.error('Error creating course:', err);
      showToast('Network error while creating course.', 'error');
    }
  });
});

// Setup User Display details
function setupHeaderProfile() {
  if (!currentUser) return;
  document.getElementById('profile-name').textContent = currentUser.username;
  document.getElementById('profile-avatar').textContent = currentUser.username.charAt(0).toUpperCase();
}

// Switch Tabs
function switchTab(tabName) {
  document.querySelectorAll('.tab-content').forEach(tab => {
    tab.style.display = 'none';
  });
  
  document.getElementById(`tab-${tabName}`).style.display = 'block';

  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.remove('active');
  });

  const activeNavItem = document.getElementById(`nav-${tabName}`);
  if (activeNavItem) activeNavItem.classList.add('active');

  const titleEl = document.getElementById('dash-title');
  const subtitleEl = document.getElementById('dash-subtitle');
  if (tabName === 'courses') {
    titleEl.textContent = 'My Courses';
    subtitleEl.textContent = 'Create courses, generate attendance QR codes, and view logs.';
    loadCourses();
  } else {
    titleEl.textContent = 'Attendance History';
    subtitleEl.textContent = 'Review previous classes, audit attendees, and export registers.';
    loadSessionsTable();
  }
}

// Fetch and display lecturer's courses
async function loadCourses() {
  const grid = document.getElementById('courses-grid');
  try {
    const res = await fetch('/api/lecturer/courses');
    const data = await res.json();

    if (data.success) {
      if (data.courses.length === 0) {
        grid.innerHTML = `
          <div class="panel" style="grid-column: 1/-1; text-align: center; color: var(--text-muted); padding: 3rem 1.5rem;">
            <svg style="width: 48px; height: 48px; stroke: currentColor; stroke-width: 1.5; fill: none; margin-bottom: 1rem;" viewBox="0 0 24 24"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
            <p style="font-size: 1.1rem; margin-bottom: 1rem;">No courses found. Add a course first to start generating QR codes.</p>
            <button class="btn btn-primary btn-sm" onclick="openCreateCourseModal()">Add Your First Course</button>
          </div>
        `;
        return;
      }

      grid.innerHTML = data.courses.map(course => `
        <div class="panel" style="margin-bottom: 0; display: flex; flex-direction: column; justify-content: space-between; border-color: rgba(255, 255, 255, 0.08);">
          <div>
            <span style="font-size: 0.8rem; color: var(--primary); font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase;">Course Module</span>
            <h2 style="font-size: 1.5rem; margin: 4px 0 8px 0; color: var(--text-main);">${escapeHTML(course.course_code)}</h2>
            <h3 style="font-size: 1rem; font-weight: 500; color: var(--text-muted); margin-bottom: 1.5rem; line-height: 1.4;">${escapeHTML(course.course_name)}</h3>
          </div>
          <button class="btn btn-primary" style="width: 100%;" onclick="startAttendanceSession(${course.id})">
            <svg style="width:18px; height:18px; fill:none; stroke:currentColor; stroke-width:2;" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><rect x="7" y="7" width="3" height="3"></rect><rect x="14" y="7" width="3" height="3"></rect><rect x="7" y="14" width="3" height="3"></rect><rect x="14" y="14" width="3" height="3"></rect></svg>
            <span>Generate QR Attendance</span>
          </button>
        </div>
      `).join('');
    }
  } catch (err) {
    console.error('Error fetching courses:', err);
    grid.innerHTML = '<div class="panel" style="grid-column: 1/-1; text-align: center; color: var(--danger);">Failed to retrieve courses from the database.</div>';
  }
}

// Generate new session & show QR code
async function startAttendanceSession(courseId) {
  try {
    const res = await fetch('/api/lecturer/generate-qr', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ course_id: courseId })
    });

    const data = await res.json();
    if (data.success) {
      currentActiveSession = data.session;
      
      // Update UI elements
      document.getElementById('qr-modal-course-title').textContent = data.session.course_code;
      document.getElementById('qr-modal-course-name').textContent = data.session.course_name;
      document.getElementById('qr-image').src = data.session.qrCode;
      document.getElementById('qr-backup-token').textContent = data.session.token;
      document.getElementById('qr-scanned-count').textContent = '0';
      document.getElementById('qr-students-list').innerHTML = '<li style="color: var(--text-muted); text-align: center;">No students have scanned yet.</li>';
      
      // Open modal
      document.getElementById('qr-modal').style.display = 'flex';
      
      // Start real-time attendance polling (every 2 seconds)
      startAttendancePolling(data.session.id);
    } else {
      showToast(data.error || 'Failed to generate session QR code.', 'error');
    }
  } catch (err) {
    console.error('Error opening session:', err);
    showToast('Failed to connect to backend server.', 'error');
  }
}

// Start active polling for scanned students list
function startAttendancePolling(sessionId) {
  if (activePollInterval) clearInterval(activePollInterval);
  
  activePollInterval = setInterval(async () => {
    try {
      const res = await fetch(`/api/lecturer/sessions/${sessionId}/attendance`);
      const data = await res.json();
      
      if (data.success) {
        document.getElementById('qr-scanned-count').textContent = data.attendance.length;
        
        const list = document.getElementById('qr-students-list');
        if (data.attendance.length === 0) {
          list.innerHTML = '<li style="color: var(--text-muted); text-align: center;">No students have scanned yet.</li>';
        } else {
          list.innerHTML = data.attendance.map(student => {
            const time = new Date(student.marked_at).toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit'
            });
            return `
              <li style="display:flex; justify-content:space-between; padding:4px 0; border-bottom:1px solid rgba(255,255,255,0.03);">
                <span style="font-weight:600;">${escapeHTML(student.username)}</span>
                <span style="color:var(--text-muted); font-size:0.75rem;">Checked-in at ${time}</span>
              </li>
            `;
          }).join('');
        }
      }
    } catch (err) {
      console.error('Error polling attendance:', err);
    }
  }, 2000);
}

// Close QR session window and stop polling (leaves session active until button clicked)
function closeQRModal() {
  if (activePollInterval) {
    clearInterval(activePollInterval);
    activePollInterval = null;
  }
  document.getElementById('qr-modal').style.display = 'none';
  loadSessionsTable();
}

// Force stop verification (Close session completely)
async function stopQRVerification() {
  if (!currentActiveSession) return;
  
  try {
    const res = await fetch('/api/lecturer/sessions/toggle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: currentActiveSession.id, is_active: false })
    });
    const data = await res.json();
    
    if (data.success) {
      showToast('Attendance window closed. Verification is locked.', 'success');
      closeQRModal();
    } else {
      showToast('Failed to close attendance window.', 'error');
    }
  } catch (err) {
    console.error('Error closing session:', err);
    showToast('Failed to reach backend.', 'error');
  }
}

// Toggle session active/closed in history table
async function toggleSessionStatus(sessionId, currentStatus) {
  try {
    const res = await fetch('/api/lecturer/sessions/toggle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: sessionId, is_active: !currentStatus })
    });
    const data = await res.json();
    if (data.success) {
      showToast(`Session ${!currentStatus ? 're-opened' : 'closed'} successfully`, 'success');
      loadSessionsTable();
    } else {
      showToast(data.error || 'Failed to toggle session state.', 'error');
    }
  } catch (err) {
    console.error('Error toggling session status:', err);
    showToast('Failed to connect to database.', 'error');
  }
}

// Fetch past attendance sessions
async function loadSessionsTable() {
  const tbody = document.getElementById('sessions-table-body');
  try {
    const res = await fetch('/api/lecturer/sessions');
    const data = await res.json();

    if (data.success) {
      if (data.sessions.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 2rem;">No past sessions found. Open courses and start a class to generate registers.</td></tr>';
        return;
      }

      tbody.innerHTML = data.sessions.map(sess => {
        const formattedDate = new Date(sess.session_date).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });

        const statusClass = sess.is_active ? 'badge-success' : 'badge-danger';
        const statusText = sess.is_active ? 'Open' : 'Closed';
        const toggleBtnText = sess.is_active ? 'Close' : 'Re-open';

        return `
          <tr>
            <td style="font-weight: 600;">${escapeHTML(sess.course_code)}</td>
            <td>${escapeHTML(sess.course_name)}</td>
            <td>${formattedDate}</td>
            <td style="font-weight:700; color:var(--accent-blue);">${sess.attendance_count} students</td>
            <td><span class="badge ${statusClass}">${statusText}</span></td>
            <td>
              <div style="display: flex; gap: 8px;">
                <button class="btn btn-primary btn-sm" onclick="openAttendanceModal(${sess.id})">
                  <svg style="width:14px; height:14px; fill:none; stroke:currentColor; stroke-width:2;" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                  <span>View sheet</span>
                </button>
                <button class="btn btn-secondary btn-sm" onclick="toggleSessionStatus(${sess.id}, ${sess.is_active})">
                  <span>${toggleBtnText}</span>
                </button>
              </div>
            </td>
          </tr>
        `;
      }).join('');
    }
  } catch (err) {
    console.error('Error fetching sessions:', err);
    tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: var(--danger); padding: 2rem;">Error fetching history logs.</td></tr>';
  }
}

// Open attendance list modal
async function openAttendanceModal(sessionId) {
  const tbody = document.getElementById('attendance-modal-table-body');
  tbody.innerHTML = '<tr><td colspan="3" style="text-align: center; color: var(--text-muted); padding: 2rem;">Loading attendance records...</td></tr>';
  
  document.getElementById('attendance-modal').style.display = 'flex';

  try {
    const res = await fetch(`/api/lecturer/sessions/${sessionId}/attendance`);
    const data = await res.json();

    if (data.success) {
      // Store session data globally for exporting
      currentAttendanceSheet = data;

      document.getElementById('att-modal-title').textContent = `${data.session.course_code} - Attendance Register`;
      
      const formattedDate = new Date(data.session.session_date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
      document.getElementById('att-modal-subtitle').textContent = `${data.session.course_name} — Class Date: ${formattedDate}`;

      if (data.attendance.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" style="text-align: center; color: var(--text-muted); padding: 2rem;">No students registered attendance for this session.</td></tr>';
        return;
      }

      tbody.innerHTML = data.attendance.map(student => {
        const checkinTime = new Date(student.marked_at).toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        });

        return `
          <tr>
            <td style="font-weight: 600;">${escapeHTML(student.username)}</td>
            <td>${escapeHTML(student.email)}</td>
            <td>${checkinTime}</td>
          </tr>
        `;
      }).join('');
    } else {
      tbody.innerHTML = '<tr><td colspan="3" style="text-align: center; color: var(--danger); padding: 2rem;">Failed to retrieve sheet data.</td></tr>';
    }
  } catch (err) {
    console.error('Error fetching session details:', err);
    tbody.innerHTML = '<tr><td colspan="3" style="text-align: center; color: var(--danger); padding: 2rem;">Network connection error.</td></tr>';
  }
}

function closeAttendanceModal() {
  document.getElementById('attendance-modal').style.display = 'none';
}

// Export attendance register as CSV sheet
function exportAttendanceCSV() {
  if (!currentAttendanceSheet || !currentAttendanceSheet.attendance || currentAttendanceSheet.attendance.length === 0) {
    showToast('No registers available to export.', 'error');
    return;
  }

  const { session, attendance } = currentAttendanceSheet;
  const fileName = `${session.course_code.replace(/\s+/g, '_')}_attendance_${session.session_date}.csv`;

  // Headers
  let csvContent = `Course Code,${session.course_code}\n`;
  csvContent += `Course Name,${session.course_name}\n`;
  csvContent += `Session Date,${session.session_date}\n\n`;
  csvContent += 'Student Name,Student Email,Check-in Time\n';

  // Body
  attendance.forEach(student => {
    const time = new Date(student.marked_at).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
    csvContent += `"${student.username.replace(/"/g, '""')}","${student.email.replace(/"/g, '""')}",${time}\n`;
  });

  // Create Downloadable Element
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', fileName);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Modal controls for course
function openCreateCourseModal() {
  document.getElementById('course-form').reset();
  document.getElementById('course-modal').style.display = 'flex';
}

function closeCreateCourseModal() {
  document.getElementById('course-modal').style.display = 'none';
}

// Logout handler
async function logout() {
  try {
    const res = await fetch('/api/auth/logout', {
      method: 'POST'
    });
    const data = await res.json();
    if (data.success) {
      window.location.href = '/index.html';
    }
  } catch (err) {
    window.location.href = '/index.html';
  }
}

// Helper: Escape HTML strings for safety
function escapeHTML(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
