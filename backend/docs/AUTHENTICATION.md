# Authentication System

This document provides an overview of the authentication system implementation in the backend.

## Architecture Overview

The authentication system is built with the following components:

### Core Technologies
- **Express.js**: Web framework for the API
- **JWT (JSON Web Tokens)**: Token-based authentication
- **bcrypt**: Password hashing and comparison
- **Joi**: Input validation
- **Supertest + Jest**: Integration testing

### Directory Structure
```
backend/src/
├── controllers/
│   └── authController.js    # Authentication logic
├── middleware/
│   └── auth.js             # Authentication & authorization middleware
├── models/
│   └── user.js             # User data model (in-memory storage)
├── routes/
│   └── auth.js             # Authentication routes
├── utils/
│   ├── jwt.js              # JWT utility functions
│   ├── password.js         # Password utility functions
│   └── response.js         # Response formatting utilities
└── validation/
    └── authValidation.js   # Joi validation schemas
```

## Features

### ✅ Implemented Features
- [x] User registration with email validation
- [x] User login with password verification
- [x] JWT token generation and verification
- [x] Protected routes with authentication middleware
- [x] Role-based authorization (placeholder)
- [x] Comprehensive input validation
- [x] Consistent API response format
- [x] Integration tests covering all scenarios
- [x] Detailed API documentation

### 🔄 Security Features
- Password hashing with bcrypt (10 salt rounds)
- JWT token signing with configurable secret
- Token expiration configuration
- Input sanitization and validation
- Error message sanitization in production
- CORS configuration

### 📊 Data Storage
Currently uses in-memory storage for demonstration purposes. In production, this should be replaced with:
- PostgreSQL/MySQL database
- Redis for session management
- Proper user model with relationships

## Configuration

### Environment Variables
```env
# JWT Configuration
JWT_SECRET=your_super_secret_key_here
JWT_EXPIRES_IN=24h

# Server Configuration
PORT=3000
NODE_ENV=development

# CORS Configuration
CORS_ORIGIN=http://localhost:5173
```

### Security Considerations
1. **JWT Secret**: Use a strong, random secret key in production
2. **Token Expiration**: Set appropriate expiration times based on security requirements
3. **Password Policy**: Implement additional password strength requirements
4. **Rate Limiting**: Add rate limiting to prevent brute force attacks

## API Endpoints

### Authentication Routes
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile (protected)

### Middleware
- `authenticate(req, res, next)` - Verifies JWT token and attaches user to request
- `authorize(...roles)` - Role-based authorization (placeholder)

## Testing

### Test Coverage
- ✅ User registration (success and validation errors)
- ✅ User login (success and authentication failures)
- ✅ Protected route access (with and without valid tokens)
- ✅ Input validation for all endpoints
- ✅ Error handling scenarios

### Running Tests
```bash
cd backend
npm test
```

### Test Structure
Tests are located in `backend/tests/auth.test.js` and use:
- Jest as the test runner
- Supertest for HTTP assertions
- In-memory user reset between tests

## Development Workflow

### Adding New Authentication Features
1. Add validation schemas in `src/validation/`
2. Implement controller logic in `src/controllers/`
3. Define routes in `src/routes/`
4. Add middleware if needed in `src/middleware/`
5. Write comprehensive tests
6. Update documentation

### Code Style
- ES6+ modules with import/export
- Async/await for asynchronous operations
- Consistent error handling
- JSDoc comments for functions
- Follow existing naming conventions

## Production Considerations

### Database Integration
Replace the in-memory user store with a proper database:

```javascript
// Example: PostgreSQL integration
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export const findUserByEmail = async (email) => {
  const result = await pool.query(
    'SELECT * FROM users WHERE email = $1',
    [email]
  );
  return result.rows[0] || null;
};
```

### Additional Security Measures
1. **Rate Limiting**: Implement express-rate-limit
2. **Account Lockout**: After failed login attempts
3. **Email Verification**: For account activation
4. **Password Reset**: Secure token-based password reset
5. **Two-Factor Authentication**: SMS/Email 2FA

### Monitoring and Logging
- Request logging for security audits
- Failed authentication attempt tracking
- Token usage monitoring
- Performance metrics

## Troubleshooting

### Common Issues

#### JWT Token Not Working
- Check JWT_SECRET environment variable
- Verify token format in Authorization header
- Ensure token hasn't expired

#### Password Verification Failing
- Ensure passwords are hashed before storage
- Check bcrypt comparison logic
- Verify password length requirements

#### CORS Issues
- Check CORS_ORIGIN environment variable
- Verify frontend URL configuration
- Ensure preflight requests are handled

### Debug Mode
Set `NODE_ENV=development` to see detailed error messages in responses.

## Contributing

When contributing to the authentication system:

1. Follow existing code patterns and conventions
2. Write comprehensive tests for new features
3. Update documentation for API changes
4. Consider security implications of all changes
5. Test in both development and production-like environments

## License

This authentication system is part of the monorepo project and follows the same licensing terms.