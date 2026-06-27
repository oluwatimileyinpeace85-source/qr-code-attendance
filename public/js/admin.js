// Admin Dashboard Scripts

let currentUser = null;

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
    if (!data.success || data.user.role !== 'admin') {
      window.location.href = '/index.html';
      return;
    }
    
    currentUser = data.user;
    setupHeaderProfile();
    loadDashboardStats();
    loadUsersTable();
  } catch (err) {
    window.location.href = '/index.html';
  }

  // Handle Form Submission (Create or Edit User)
  document.getElementById('user-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const userId = document.getElementById('user-id').value;
    const username = document.getElementById('user-username').value.trim();
    const email = document.getElementById('user-email').value.trim();
    const role = document.getElementById('user-role').value;
    const password = document.getElementById('user-password').value;

    const isEdit = !!userId;

    // Validate password for new user
    if (!isEdit && (!password || password.length < 6)) {
      showToast('Password is required and must be at least 6 characters.', 'error');
      return;
    }

    const payload = { username, email, role };
    if (password) payload.password = password;

    try {
      const url = isEdit ? `/api/admin/users/${userId}` : '/api/admin/users';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (data.success) {
        showToast(data.message || 'User saved successfully!', 'success');
        closeUserModal();
        loadDashboardStats();
        loadUsersTable();
      } else {
        showToast(data.error || 'Failed to save user.', 'error');
      }
    } catch (err) {
      console.error('Error saving user:', err);
      showToast('Server communication failure.', 'error');
    }
  });
});

// Configure Header Info
function setupHeaderProfile() {
  if (!currentUser) return;
  document.getElementById('profile-name').textContent = currentUser.username;
  document.getElementById('profile-avatar').textContent = currentUser.username.charAt(0).toUpperCase();
}

// Switch Sidebar Tabs
function switchTab(tabName) {
  // Hide all tabs
  document.querySelectorAll('.tab-content').forEach(tab => {
    tab.style.display = 'none';
  });
  
  // Show target tab
  document.getElementById(`tab-${tabName}`).style.display = 'block';

  // Toggle active sidebar items
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.remove('active');
  });

  const activeNavItem = document.getElementById(`nav-${tabName === 'dashboard' ? 'dash' : 'users'}`);
  if (activeNavItem) activeNavItem.classList.add('active');

  // Change title text
  const titleEl = document.getElementById('dash-title');
  const subtitleEl = document.getElementById('dash-subtitle');
  if (tabName === 'dashboard') {
    titleEl.textContent = 'System Overview';
    subtitleEl.textContent = 'Manage users, view usage metrics, and audit system logs.';
    loadDashboardStats();
  } else {
    titleEl.textContent = 'Manage Users';
    subtitleEl.textContent = 'Register and configure user accounts for students and lecturers.';
    loadUsersTable();
  }
}

// Load Dashboard Metrics
async function loadDashboardStats() {
  try {
    const res = await fetch('/api/admin/stats');
    const data = await res.json();
    if (data.success) {
      document.getElementById('stat-lecturers').textContent = data.stats.lecturers;
      document.getElementById('stat-students').textContent = data.stats.students;
      document.getElementById('stat-courses').textContent = data.stats.courses;
      document.getElementById('stat-attendance').textContent = data.stats.attendanceRecords;
    }
  } catch (err) {
    console.error('Error loading stats:', err);
  }
}

// Load Users Database Table
async function loadUsersTable() {
  const tbody = document.getElementById('users-table-body');
  try {
    const res = await fetch('/api/admin/users');
    const data = await res.json();
    
    if (data.success) {
      if (data.users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; color: var(--text-muted); padding: 2rem;">No system users found. Click Add New User to register one.</td></tr>';
        return;
      }

      tbody.innerHTML = data.users.map(user => {
        const formattedDate = new Date(user.created_at).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });
        
        const badgeClass = user.role === 'lecturer' ? 'badge-info' : 'badge-success';

        return `
          <tr>
            <td style="font-weight: 600;">${escapeHTML(user.username)}</td>
            <td>${escapeHTML(user.email)}</td>
            <td><span class="badge ${badgeClass}">${user.role}</span></td>
            <td>${formattedDate}</td>
            <td>
              <div style="display: flex; gap: 8px;">
                <button class="btn btn-secondary btn-sm" onclick="openEditUserModal(${JSON.stringify(user).replace(/"/g, '&quot;')})">
                  <svg style="width:14px; height:14px; fill:none; stroke:currentColor; stroke-width:2;" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                  <span>Edit</span>
                </button>
                <button class="btn btn-danger btn-sm" onclick="deleteUser(${user.id})">
                  <svg style="width:14px; height:14px; fill:none; stroke:currentColor; stroke-width:2;" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                  <span>Delete</span>
                </button>
              </div>
            </td>
          </tr>
        `;
      }).join('');
    }
  } catch (err) {
    console.error('Error fetching user database:', err);
    tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; color: var(--danger); padding: 2rem;">Error communicating with server. Please try again.</td></tr>';
  }
}

// Modal controls
function openAddUserModal() {
  document.getElementById('user-form').reset();
  document.getElementById('user-id').value = '';
  document.getElementById('modal-title').textContent = 'Add System User';
  document.getElementById('save-btn').textContent = 'Create Account';
  
  // Password is required for new users
  document.getElementById('user-password').required = true;
  document.getElementById('pass-label').textContent = 'Password';
  document.getElementById('pass-help').textContent = 'Provide a strong password. Minimum 6 characters.';
  
  document.getElementById('user-modal').style.display = 'flex';
}

function openEditUserModal(user) {
  document.getElementById('user-form').reset();
  
  document.getElementById('user-id').value = user.id;
  document.getElementById('user-username').value = user.username;
  document.getElementById('user-email').value = user.email;
  document.getElementById('user-role').value = user.role;
  
  document.getElementById('modal-title').textContent = `Edit Account - ${user.username}`;
  document.getElementById('save-btn').textContent = 'Save Changes';
  
  // Password is not required when editing
  document.getElementById('user-password').required = false;
  document.getElementById('pass-label').textContent = 'New Password (Optional)';
  document.getElementById('pass-help').textContent = 'Leave password blank if you do not want to change it.';
  
  document.getElementById('user-modal').style.display = 'flex';
}

function closeUserModal() {
  document.getElementById('user-modal').style.display = 'none';
}

// Delete User
async function deleteUser(id) {
  if (!confirm('Are you sure you want to permanently delete this user? All their courses and database dependencies will be wiped.')) {
    return;
  }

  try {
    const res = await fetch(`/api/admin/users/${id}`, {
      method: 'DELETE'
    });
    const data = await res.json();
    
    if (data.success) {
      showToast(data.message || 'User deleted successfully', 'success');
      loadDashboardStats();
      loadUsersTable();
    } else {
      showToast(data.error || 'Failed to delete user', 'error');
    }
  } catch (err) {
    console.error('Error deleting user:', err);
    showToast('Failed to connect to the server.', 'error');
  }
}

// Log out handler
async function logout() {
  try {
    const res = await fetch('/api/auth/logout', {
      method: 'POST'
    });
    const data = await res.json();
    if (data.success) {
      window.location.href = '/index.html';
    } else {
      showToast('Logout failed.', 'error');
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
