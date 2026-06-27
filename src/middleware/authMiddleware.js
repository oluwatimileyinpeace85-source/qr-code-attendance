// Middleware to ensure user is logged in
function requireLogin(req, res, next) {
  if (req.session && req.session.user) {
    return next();
  }
  
  // If it's an API request, return JSON, otherwise redirect to login page
  if (req.path.startsWith('/api/')) {
    return res.status(401).json({ success: false, error: 'Unauthorized: Please log in' });
  }
  
  res.redirect('/index.html');
}

// Middleware to restrict access by role
function requireRole(roles) {
  return (req, res, next) => {
    if (!req.session || !req.session.user) {
      if (req.path.startsWith('/api/')) {
        return res.status(401).json({ success: false, error: 'Unauthorized: Please log in' });
      }
      return res.redirect('/index.html');
    }

    const userRole = req.session.user.role;
    if (roles.includes(userRole)) {
      return next();
    }

    if (req.path.startsWith('/api/')) {
      return res.status(430).json({ success: false, error: 'Access Denied: Insufficient permissions' });
    }
    
    // Redirect to their respective dashboards based on role
    if (userRole === 'admin') return res.redirect('/admin.html');
    if (userRole === 'lecturer') return res.redirect('/lecturer.html');
    if (userRole === 'student') return res.redirect('/student.html');
    
    res.redirect('/index.html');
  };
}

module.exports = {
  requireLogin,
  requireRole
};
