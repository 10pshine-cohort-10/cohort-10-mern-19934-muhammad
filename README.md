# NotesMesh

NotesMesh is a private notes workspace built for the 10Pearls SHINE MERN assignment. It uses a React + TypeScript frontend and an Express 5 + TypeScript API backed by MongoDB.

## Features
- Account registration and login with short-lived access tokens and rotating refresh sessions.
- Protected routes and per-user note ownership.
- Create, view, edit, and delete notes.
- Markdown writing and safe preview (raw HTML is not enabled).
- Search, tag filtering, sorting, pagination, pinning, and archiving.
- Dark and light themes, responsive workspace, and profile/session controls.
- Pino application/HTTP logging, centralized API errors, and backend tests.

## Requirements
- Node.js 22+
- MongoDB Community Server or a MongoDB connection URI
- npm

## Run the backend
```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Edit `backend/.env`. Set your MongoDB URI and generate two different secrets (run this command twice):
```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Put the first output in `JWT_ACCESS_SECRET` and the second in `JWT_REFRESH_SECRET`. Never commit `.env`.
Then start the API:
```powershell
npm run dev
```
The API runs at `http://localhost:5000`.

## Run the frontend
Open a second terminal:
```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```
Open `http://localhost:5173`. The default API URL is `http://localhost:5000/api/v1`; change `VITE_API_URL` in `frontend/.env` if your backend uses another address.

## Quality checks
From `backend`:
```powershell
npm run typecheck
npm run build
npm test
npm run test:coverage
```
From `frontend`:
```powershell
npm run build
```

## Project structure
- `backend/src/config`: environment and MongoDB configuration.
- `backend/src/controllers`: HTTP request handlers.
- `backend/src/middleware`: authentication, validation, and error handling.
- `backend/src/models`: Mongoose user, session, and note schemas.
- `backend/src/routes`: versioned API route definitions.
- `backend/src/services`: business logic for authentication and notes.
- `backend/src/utils`: shared errors, cryptography, and logging utilities.
- `backend/tests`: backend unit and API integration tests.
- `frontend/src/App.tsx`: application routing and authentication provider.
- `frontend/src/components`: reusable note editor, profile modal, and route guards.
- `frontend/src/context`: authentication state and session handling.
- `frontend/src/pages`: login/registration and notes dashboard screens.
- `frontend/src/services`: API client with automatic access-token refresh.
- `frontend/src/types`: shared frontend TypeScript types.

See [backend/README.md](backend/README.md) for the backend API contract and setup details.
