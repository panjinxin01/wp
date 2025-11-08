# Authentication API Documentation

This document describes the authentication endpoints available in the backend API.

## Base URL
```
http://localhost:3000/api/auth
```

## Authentication Flow

The authentication system uses JWT (JSON Web Tokens) for securing API endpoints. The flow is as follows:

1. **Register**: Create a new user account
2. **Login**: Authenticate with email/password to receive a JWT
3. **Access Protected Routes**: Include the JWT in the Authorization header for subsequent requests

## Response Format

All API responses follow a consistent format:

### Success Response
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {
    // Response data here
  }
}
```

### Error Response
```json
{
  "success": false,
  "error": "Error Type",
  "message": "Human-readable error message"
}
```

## Endpoints

### 1. Register User

**POST** `/api/auth/register`

Creates a new user account.

#### Request Body
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}
```

#### Request Validation
- `name`: Required, string, 2-50 characters
- `email`: Required, valid email format
- `password`: Required, string, minimum 6 characters

#### Response (201 Created)
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "id": 1,
      "name": "John Doe",
      "email": "john@example.com",
      "role": "user",
      "createdAt": "2023-11-08T13:45:00.000Z",
      "updatedAt": "2023-11-08T13:45:00.000Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### Error Responses
- **400 Bad Request**: Validation errors
- **409 Conflict**: User with email already exists

### 2. Login User

**POST** `/api/auth/login`

Authenticates a user and returns a JWT token.

#### Request Body
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

#### Request Validation
- `email`: Required, valid email format
- `password`: Required, string

#### Response (200 OK)
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": 1,
      "name": "John Doe",
      "email": "john@example.com",
      "role": "user"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### Error Responses
- **400 Bad Request**: Validation errors
- **401 Unauthorized**: Invalid credentials

### 3. Get User Profile

**GET** `/api/auth/profile`

Retrieves the current user's profile information.

#### Authentication
Requires a valid JWT token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

#### Response (200 OK)
```json
{
  "success": true,
  "message": "Profile retrieved successfully",
  "data": {
    "user": {
      "id": 1,
      "name": "John Doe",
      "email": "john@example.com",
      "role": "user"
    }
  }
}
```

#### Error Responses
- **401 Unauthorized**: Missing or invalid token
- **403 Forbidden**: Insufficient permissions

## Error Codes

| Status Code | Description | Example Scenarios |
|-------------|-------------|-------------------|
| 200 | OK | Successful request |
| 201 | Created | User registered successfully |
| 400 | Bad Request | Validation errors, malformed request |
| 401 | Unauthorized | Missing/invalid token, wrong credentials |
| 403 | Forbidden | Insufficient permissions |
| 409 | Conflict | User already exists |
| 500 | Internal Server Error | Server-side errors |

## Security Features

### Password Security
- Passwords are hashed using bcrypt with salt rounds of 10
- Passwords are never returned in API responses

### JWT Security
- Tokens are signed using a secret key (JWT_SECRET environment variable)
- Tokens have configurable expiration (JWT_EXPIRES_IN environment variable)
- Tokens must be provided in the Authorization header with "Bearer" prefix

### Input Validation
- All inputs are validated using Joi schemas
- Comprehensive error messages for validation failures
- Protection against injection attacks

## Environment Variables

Create a `.env` file in the backend directory with the following variables:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRES_IN=24h

# CORS Configuration
CORS_ORIGIN=http://localhost:5173
```

## Testing

The authentication endpoints are covered by comprehensive integration tests using Jest and Supertest. To run the tests:

```bash
cd backend
npm test
```

Tests cover:
- Happy path scenarios (successful registration, login, profile access)
- Error scenarios (validation errors, authentication failures)
- Edge cases (malformed requests, invalid tokens)

## Usage Examples

### Register a new user
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "password123"
  }'
```

### Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "password123"
  }'
```

### Access protected route
```bash
curl -X GET http://localhost:3000/api/auth/profile \
  -H "Authorization: Bearer your-jwt-token-here"
```

## Future Enhancements

- Email verification for registration
- Password reset functionality
- Role-based access control (admin, moderator, etc.)
- Refresh token mechanism
- Rate limiting for authentication endpoints
- Account lockout after failed attempts
- Two-factor authentication support