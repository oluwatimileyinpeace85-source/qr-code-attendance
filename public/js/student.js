// Student Dashboard Scripts

let currentUser = null;
let html5Qrcode = null;
const scannerId = "reader";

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

// Check authorization and load history
document.addEventListener('DOMContentLoaded', async () => {
  try {
    const res = await fetch('/api/auth/profile');
    const data = await res.json();
    if (!data.success || data.user.role !== 'student') {
      window.location.href = '/index.html';
      return;
    }
    
    currentUser = data.user;
    setupHeaderProfile();
    loadAttendanceHistory();
    
    // Initialize QR Code reader object
    html5Qrcode = new Html5Qrcode(scannerId);
  } catch (err) {
    window.location.href = '/index.html';
  }

  // Handle Manual Token Form Submit
  document.getElementById('manual-token-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const token = document.getElementById('manual-token').value.trim();
    if (!token) return;

    submitAttendanceToken(token);
  });
});

// Setup header
function setupHeaderProfile() {
  if (!currentUser) return;
  document.getElementById('profile-name').textContent = currentUser.username;
  document.getElementById('profile-avatar').textContent = currentUser.username.charAt(0).toUpperCase();
}

// Switch Tabs
function switchTab(tabName) {
  // If leaving scan tab, make sure scanner is stopped
  if (tabName !== 'scan') {
    stopScanner();
  }

  document.querySelectorAll('.tab-content').forEach(tab => {
    tab.style.display = 'none';
  });
  
  document.getElementById(`tab-${tabName}`).style.display = 'block';

  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.remove('active');
  });

  const activeNavItem = document.getElementById(`nav-${tabName === 'scan' ? 'scan' : 'history'}`);
  if (activeNavItem) activeNavItem.classList.add('active');

  const titleEl = document.getElementById('dash-title');
  const subtitleEl = document.getElementById('dash-subtitle');
  if (tabName === 'scan') {
    titleEl.textContent = 'Scan QR Code';
    subtitleEl.textContent = 'Mark your attendance by scanning your lecturer\'s QR code.';
  } else {
    titleEl.textContent = 'My Attendance';
    subtitleEl.textContent = 'Browse your personal lecture register records.';
    loadAttendanceHistory();
  }
}

// HTML5-QR Code Scanner Operations
async function startScanner() {
  const startBtn = document.getElementById('start-scan-btn');
  const stopBtn = document.getElementById('stop-scan-btn');

  try {
    // Config object
    const config = {
      fps: 10,
      qrbox: { width: 250, height: 250 },
      aspectRatio: 1.0
    };

    startBtn.disabled = true;
    startBtn.textContent = "Requesting Camera...";

    // Start scanner using the default back-facing camera
    await html5Qrcode.start(
      { facingMode: "environment" },
      config,
      async (decodedText) => {
        // QR Code Scanned successfully!
        showToast('QR Code captured! Submitting...', 'success');
        stopScanner();
        submitAttendanceToken(decodedText);
      },
      (errorMessage) => {
        // Verbose scan error logs. We ignore them to prevent logging spam.
      }
    );

    // Toggle button displays
    startBtn.style.display = 'none';
    startBtn.disabled = false;
    startBtn.textContent = "Start Scanner Camera";
    stopBtn.style.display = 'inline-flex';

  } catch (err) {
    console.error("Camera access failed:", err);
    showToast("Could not access camera. Please allow camera permissions or enter the token manually.", "error");
    startBtn.disabled = false;
    startBtn.textContent = "Start Scanner Camera";
  }
}

// Stop HTML5 Camera scanner
async function stopScanner() {
  const startBtn = document.getElementById('start-scan-btn');
  const stopBtn = document.getElementById('stop-scan-btn');

  if (html5Qrcode && html5Qrcode.isScanning) {
    try {
      await html5Qrcode.stop();
      stopBtn.style.display = 'none';
      startBtn.style.display = 'inline-flex';
    } catch (err) {
      console.error("Failed to stop scanner:", err);
    }
  }
}

// Call API to mark attendance
async function submitAttendanceToken(token) {
  try {
    const res = await fetch('/api/student/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: token })
    });

    const data = await res.json();

    if (data.success) {
      showToast(`Success! Attendance registered for ${data.course.code} (${data.course.name})`, 'success');
      document.getElementById('manual-token').value = '';
      
      // Auto switch to history to see it
      setTimeout(() => {
        switchTab('history');
      }, 1500);
    } else {
      showToast(data.error || 'Failed to register attendance.', 'error');
    }
  } catch (err) {
    console.error('Error submitting token:', err);
    showToast('Failed to connect to backend.', 'error');
  }
}

// Load attendance history for the logged in student
async function loadAttendanceHistory() {
  const tbody = document.getElementById('history-table-body');
  try {
    const res = await fetch('/api/student/history');
    const data = await res.json();

    if (data.success) {
      if (data.history.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; color: var(--text-muted); padding: 2rem;">No attendance records found. Scan a lecturer\'s QR to register class presence.</td></tr>';
        return;
      }

      tbody.innerHTML = data.history.map(row => {
        const dateObj = new Date(row.marked_at);
        const formattedDate = dateObj.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });
        const formattedTime = dateObj.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit'
        });

        return `
          <tr>
            <td style="font-weight: 600;">${escapeHTML(row.course_code)}</td>
            <td>${escapeHTML(row.course_name)}</td>
            <td>${escapeHTML(row.lecturer_name)}</td>
            <td>${formattedDate} at ${formattedTime}</td>
            <td><span class="badge badge-success">Present</span></td>
          </tr>
        `;
      }).join('');
    }
  } catch (err) {
    console.error('Error fetching student history:', err);
    tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; color: var(--danger); padding: 2rem;">Failed to fetch history logs from server.</td></tr>';
  }
}

// Logout handler
async function logout() {
  stopScanner();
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
