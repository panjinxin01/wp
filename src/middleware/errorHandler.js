export const errorHandler = (err, req, res, next) => {
  if (process.env.NODE_ENV !== 'test') {
    console.error('Error:', err);
  }
  
  if (err.code === 'ENOENT') {
    return res.status(404).json({
      success: false,
      message: 'File or directory not found'
    });
  }
  
  if (err.code === 'EACCES') {
    return res.status(403).json({
      success: false,
      message: 'Permission denied'
    });
  }
  
  if (err.code === 'EEXIST') {
    return res.status(409).json({
      success: false,
      message: 'File or directory already exists'
    });
  }
  
  if (err.message && err.message.includes('Path traversal')) {
    return res.status(403).json({
      success: false,
      message: 'Invalid path: path traversal detected'
    });
  }
  
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }
  
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal server error';
  
  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

export const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
};
