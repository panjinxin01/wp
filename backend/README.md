# Backend API

Express.js REST API backend for the monorepo project.

## Features

- Express server with health check endpoint
- CORS support
- Environment variable management
- Basic error handling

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

### Linting

```bash
npm run lint
```

## API Endpoints

- `GET /api` - Welcome endpoint
- `GET /api/health` - Health check

## Project Structure

```
backend/
├── src/
│   └── index.js         # Main application entry point
├── dist/                # Built files (generated)
├── tests/               # Test files (CI-ready)
├── .env.example         # Environment variables template
├── package.json         # Project dependencies
└── README.md            # This file
```
