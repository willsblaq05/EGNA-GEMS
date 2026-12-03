# EGNA GEMS

A production-ready accessories and jewellery sales website with WhatsApp ordering and an admin dashboard.

## Tech Stack

**Frontend:** React, Vite, JavaScript, Tailwind CSS
**Backend:** Python, FastAPI, SQLModel, PostgreSQL, Alembic

**Planned services (later phases):**
- Cloudinary — image storage and optimisation
- JWT + Argon2 — admin authentication
- Vercel — frontend deployment
- Render — backend deployment
- Neon — managed PostgreSQL

## Project Structure

```
EGNA GEMS/
├── frontend/    # React + Vite + Tailwind
├── backend/     # FastAPI + SQLModel
├── .gitignore
└── README.md
```

## Development

```powershell
# Frontend
cd frontend
npm.cmd install
npm.cmd run dev

# Backend
cd backend
.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload
```

API documentation is served at `http://127.0.0.1:8000/docs` while the backend is running.

## Phase Status

- [x] Phase 1 — Project foundation
- [ ] Phase 2 — Frontend foundation
- [ ] Phase 3 — Database
- [ ] Phase 4 — Image storage
- [ ] Phase 5 — Authentication
- [ ] Phase 6 — Deployment
