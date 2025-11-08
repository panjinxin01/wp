# Backend API

Express.js REST API backend for the monorepo project.

## Features

- Express server with health check endpoint
- CORS support
- Environment variable management
- Basic error handling
- **Authentication System**:
  - User registration and login
  - JWT token-based authentication
  - Password hashing with bcrypt
  - Input validation with Joi
  - Protected routes and middleware
  - Role-based authorization (placeholder)
  - Comprehensive integration tests

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn

### Installation

```bash
npm install
```

### Environment Setup

Copy `.env.example` to `.env` and configure your settings:

```bash
cp .env.example .env
```

### Development

```bash
npm run dev
```

Server will start on `http://localhost:3000` (or port specified in `.env`)

### Build

```bash
npm run build
```

### Testing

```bash
npm test
```

### Linting

```bash
npm run lint
```

## API Endpoints

### General
- `GET /api` - Welcome endpoint
- `GET /api/health` - Health check

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile (protected)

For detailed API documentation, see [docs/api.md](./docs/api.md).

## Project Structure

```
backend/
├── src/
│   ├── controllers/     # Route controllers
│   ├── middleware/      # Express middleware
│   ├── models/          # Data models
│   ├── routes/          # API routes
│   ├── utils/           # Utility functions
│   ├── validation/      # Input validation schemas
│   ├── app.js           # Express app configuration
│   └── index.js         # Main application entry point
├── dist/                # Built files (generated)
├── tests/               # Integration tests
├── docs/                # API documentation
├── .env.example         # Environment variables template
├── jest.config.js       # Jest test configuration
├── package.json         # Project dependencies
└── README.md            # This file
```
