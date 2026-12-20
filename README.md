# C-ODE

Competitive programming platform — initialization phase.

## Tech stack

- Frontend: React, JavaScript, Vite, Tailwind CSS (configured, not themed)
- Backend: Node.js, Express.js
- Version control: Git
- Linting/formatting: ESLint, Prettier

## Project structure

```
C-ODE/
├── frontend/          # Vite + React (JavaScript)
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── features/
│       ├── layouts/
│       ├── hooks/
│       ├── services/
│       ├── styles/
│       ├── assets/
│       └── utils/
├── backend/           # Node.js + Express
│   └── src/
│       ├── routes/
│       ├── controllers/
│       ├── services/
│       ├── models/
│       ├── middlewares/
│       ├── config/
│       └── utils/
├── docs/
├── tests/
├── .gitignore
└── README.md
```

## Installation

1. Clone the repository and open the `C-ODE` folder.
2. Install root dependencies:

   ```powershell
   npm install
   ```

3. Install frontend dependencies:

   ```powershell
   cd frontend
   npm install
   cd ..
   ```

4. Install backend dependencies:

   ```powershell
   cd backend
   npm install
   cd ..
   ```

5. Configure environment variables. Copy the example files and adjust as needed:

   ```powershell
   copy backend\.env.example backend\.env
   ```

   No frontend `.env` is required for this phase.

## Startup

### Start both servers (root command)

```powershell
npm run dev
```

This runs the backend (http://localhost:5000) and frontend (http://localhost:3000) concurrently.

### Start individually

Backend:

```powershell
npm run start:backend
```

Frontend:

```powershell
npm run dev:frontend
```

### Production build (frontend)

```powershell
npm run build:frontend
```

## Verification

- Health-check endpoint: `GET http://localhost:5000/api/health`
  Returns `{ "status": "ok", "timestamp": "..." }`.
- Linting: `npm run lint` (backend and frontend).
- Format: `npm run format`.
- Tests: `npm test`.

## Notes

- This phase intentionally contains no website design, no competition pages, no
  colors/fonts/animations, no UI component libraries, no authentication, no
  database logic, and no competition rules.
- A minimal React placeholder (`frontend/src/App.jsx`) verifies that React and
  Vite work. UI components will be integrated in separate development steps.
