export const successResponse = (res, data, message = 'Success', statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

export const errorResponse = (res, error, message = 'Error', statusCode = 500) => {
  console.error(error);
  return res.status(statusCode).json({
    success: false,
    message,
    error: process.env.NODE_ENV === 'production' ? 'Internal Server Error' : error.message,
  });
};

export const validationErrorResponse = (res, message, statusCode = 400) => {
  return res.status(statusCode).json({
    success: false,
    error: 'Validation Error',
    message,
  });
};