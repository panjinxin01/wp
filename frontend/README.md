# Frontend Application

Vue 3 + Vite + Element Plus frontend for the monorepo project.

## Features

- Vue 3 with Composition API
- Vite for fast development and building
- Element Plus UI component library
- Health check integration with backend API
- Modern responsive design

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn

### Installation

```bash
npm install
```

### Environment Setup

Copy `.env.example` to `.env.local` and configure your settings:

```bash
cp .env.example .env.local
```

### Development

```bash
npm run dev
```

Application will start on `http://localhost:5173`

### Build

```bash
npm run build
```

### Preview

```bash
npm run preview
```

### Linting

```bash
npm run lint
```

## Project Structure

```
frontend/
├── src/
│   ├── main.js          # Application entry point
│   └── App.vue          # Root component
├── dist/                # Built files (generated)
├── tests/               # Test files (CI-ready)
├── index.html           # HTML entry point
├── vite.config.js       # Vite configuration
├── .env.example         # Environment variables template
├── package.json         # Project dependencies
└── README.md            # This file
```

## API Integration

The frontend communicates with the backend API using the `VITE_API_BASE_URL` environment variable. By default, it connects to `http://localhost:3000`.
