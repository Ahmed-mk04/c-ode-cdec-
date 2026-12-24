# Installation and startup

See the root [`README.md`](../README.md) for installation and startup instructions.

## Quick reference

| Task | Command |
|------|---------|
| Install everything | `npm install` (root), then `npm install` in `frontend/` and `backend/` |
| Start both servers | `npm run dev` |
| Start backend only | `npm run start:backend` |
| Start frontend only | `npm run dev:frontend` |
| Build frontend | `npm run build:frontend` |
| Lint | `npm run lint` |
| Format | `npm run format` |
| Run unit tests | `npm test` |
| Run isolated Chrome regressions | start a fresh Vite server on `localhost:3014`, then `npm run test:browser` |

## Environment variables

Copy `backend/.env.example` to `backend/.env` and adjust:

```
PORT=5000
NODE_ENV=development
API_PREFIX=/api
```
