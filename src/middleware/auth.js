export const authenticateUser = (req, res, next) => {
  const userId = req.headers['x-user-id'];
  
  if (!userId) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Provide X-User-Id header.'
    });
  }
  
  if (!/^[a-zA-Z0-9_-]+$/.test(userId)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid user ID format'
    });
  }
  
  req.userId = userId;
  next();
};
