// Auth scripts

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

  // Fade out and remove
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    toast.style.transition = 'all 0.4s ease';
    setTimeout(() => {
      toast.remove();
    }, 400);
  }, 3500);
}

// Check if user is already logged in on loading login page
document.addEventListener('DOMContentLoaded', async () => {
  const loginForm = document.getElementById('login-form');
  if (!loginForm) return;

  try {
    const res = await fetch('/api/auth/profile');
    const data = await res.json();
    if (data.success) {
      // Redirect to appropriate dashboard
      const role = data.user.role;
      window.location.href = `/${role}.html`;
    }
  } catch (err) {
    // Normal, user is not logged in
  }

  // Login Form Submission
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const errorAlert = document.getElementById('error-alert');
    const errorMsg = document.getElementById('error-msg');
    const submitBtn = document.getElementById('submit-btn');

    // Reset alert
    errorAlert.style.display = 'none';

    if (!email || !password) {
      errorMsg.textContent = 'Please fill in all fields.';
      errorAlert.style.display = 'flex';
      return;
    }

    // Disable button & show loading state
    submitBtn.disabled = true;
    const originalBtnText = submitBtn.innerHTML;
    submitBtn.innerHTML = `
      <svg style="width: 18px; height: 18px; animation: rotate 1s linear infinite; fill: none; stroke: currentColor; stroke-width: 2;" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke-dasharray="40 10"></circle></svg>
      <span>Signing In...</span>
    `;

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (data.success) {
        showToast('Login successful! Redirecting...', 'success');
        setTimeout(() => {
          window.location.href = `/${data.user.role}.html`;
        }, 1000);
      } else {
        errorMsg.textContent = data.error || 'Invalid credentials. Please try again.';
        errorAlert.style.display = 'flex';
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnText;
      }
    } catch (err) {
      console.error('Error logging in:', err);
      errorMsg.textContent = 'Unable to connect to the server. Please verify MySQL and server logs.';
      errorAlert.style.display = 'flex';
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnText;
    }
  });
});
