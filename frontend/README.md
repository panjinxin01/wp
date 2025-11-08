# File Manager Frontend

Vue 3 + Vite + Element Plus file manager application with authentication and chunked uploads.

## Features

- **Authentication System**: Login/register with JWT token persistence
- **File Management**: Full CRUD operations for files and folders
- **Chunked Uploads**: WebUploader.js integration with resume capability
- **Responsive Design**: Desktop-first with mobile support
- **State Management**: Pinia for reactive state management
- **Routing**: Vue Router with authentication guards
- **UI Components**: Element Plus with custom styling

## Core Functionality

### Authentication
- Login and registration forms with validation
- JWT token management (localStorage)
- Protected routes with authentication guards
- User session persistence

### File Manager
- Sidebar folder tree navigation
- Breadcrumb navigation
- Grid and list view modes
- File sorting (name, size, modified date)
- Contextual actions (rename, delete, download)
- Folder creation and management
- Multi-select operations

### Upload System
- Chunked file uploads with WebUploader.js
- Per-file progress tracking
- Upload pause/resume functionality
- Drag and drop support
- File size validation
- Concurrent upload management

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

Environment variables:
- `VITE_API_BASE_URL`: Backend API base URL (default: http://localhost:3000)
- `VITE_MAX_FILE_SIZE`: Maximum file size in bytes (default: 10GB)
- `VITE_CHUNK_SIZE`: Upload chunk size in bytes (default: 2MB)
- `VITE_MAX_CONCURRENT_UPLOADS`: Maximum concurrent uploads (default: 3)

### Development

```bash
npm run dev
```

Application will start on `http://localhost:5173`

### Build

```bash
npm run build
```

Build output will be in the `dist/` directory.

### Preview Production Build

```bash
npm run preview
```

### Linting

```bash
npm run lint
```

### Format Code

```bash
npm run format
```

## Project Structure

```
frontend/
├── src/
│   ├── components/          # Reusable Vue components
│   │   ├── CreateFolderDialog.vue
│   │   ├── RenameDialog.vue
│   │   └── UploadDialog.vue
│   ├── router/             # Vue Router configuration
│   │   └── index.js
│   ├── stores/             # Pinia state management
│   │   ├── auth.js
│   │   └── filemanager.js
│   ├── utils/              # Utility functions
│   │   ├── api.js
│   │   └── uploader.js
│   ├── views/              # Page components
│   │   ├── auth/
│   │   │   ├── Login.vue
│   │   │   └── Register.vue
│   │   └── FileManager.vue
│   ├── App.vue             # Root component
│   └── main.js             # Application entry point
├── dist/                   # Built files (generated)
├── tests/                  # Test files (CI-ready)
├── index.html              # HTML entry point
├── vite.config.js          # Vite configuration
├── .env.example            # Environment variables template
├── package.json            # Project dependencies
└── README.md               # This file
```

## API Integration

The frontend communicates with the backend API using axios with automatic token injection:

### Authentication Endpoints
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration

### File Management Endpoints
- `GET /api/files/directory?path=...` - List directory contents
- `POST /api/files/folder` - Create folder
- `PUT /api/files/rename` - Rename file/folder
- `DELETE /api/files` - Delete files/folders
- `POST /api/files/upload` - Upload files (chunked)
- `GET /api/files/download?path=...` - Download file

## Build Configuration

The application is configured for production deployment with:
- Code splitting and tree shaking
- Asset optimization
- Environment variable injection
- Source maps disabled for production

## Browser Support

- Chrome/Edge 88+
- Firefox 85+
- Safari 14+
- Modern browsers with ES2020 support
