# Smart Leads Dashboard

A full-stack Lead Management Dashboard built using the MERN stack.

## Tech Stack
- Frontend: React.js, TypeScript, TailwindCSS, Vite
- Backend: Node.js, Express.js, TypeScript, MongoDB, Mongoose

## Features
- JWT-based Role-Based Access Control (Admin vs Sales User)
- Lead Management (CRUD)
- Advanced Lead Filtering (Status, Source, Debounced Search, Sort)
- Cursor-like Server-Side Pagination
- CSV Export Functionality
- Fully Dockerized Environment

## Prerequisites
- Node.js > 18
- MongoDB > 6.0
- Docker (optional)

## Installation & Setup

1. Copy `.env.example` to `.env` in the `backend/` directory:
```bash
cp .env.example backend/.env
```

2. Start via Docker Compose (Recommended)
```bash
docker-compose up --build
```
*Frontend will be running on `http://localhost:80`*
*Backend will be running on `http://localhost:5000`*

### Manual Installation
If you prefer not to use Docker:

**Backend Setup**
```bash
cd backend
npm install
npm run dev
```

**Frontend Setup**
```bash
cd frontend
npm install
npm run dev
```

## API Documentation
The API adheres strictly to REST guidelines format.

- `POST /api/auth/register` - Create an account
- `POST /api/auth/login` - Authenticate account and receive token
- `GET /api/auth/me` - Get Session Logic Info

- `GET /api/leads` - Fetch paginated leads (Supports `?search=`, `?source=`, `?status=`, `?sort=Latest/Oldest`)
- `POST /api/leads` - Create a new Lead
- `PUT /api/leads/:id` - Update existing Lead (Creator or Admin only)
- `DELETE /api/leads/:id` - Remove Lead (Creator or Admin only)
- `GET /api/leads/export/csv` - Download CSV report mapping query filters to spreadsheet

## Submission by
GitHub Repo Url: Available inside prompt context setup.
Email Submission: ritik.yadav@servicehive.tech
