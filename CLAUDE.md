# TaskNova: instructions for AI coding assistants

TaskNova is a PERN monorepo (PostgreSQL, Express, React, Node.js) for managing projects and tasks.
This file tells an AI assistant how the project is organized and which rules it must follow.
The developer reviews, runs and approves every change.

## Structure

- `backend/` Express 5 REST API (`pg`, `bcryptjs`, `jsonwebtoken`, `zod`)
  - `src/routes/` route definitions, one file per resource
  - `src/controllers/` business logic and SQL queries
  - `src/middleware/` `protect` (JWT) and `validate` (Zod)
  - `src/validation/schemas.js` all Zod schemas
  - `sql/schema.sql` database schema, run on the first start of the database
  - `tests/api-validation.mjs` automated API checks (`npm run test:api`)
- `frontend/` React + Vite + Tailwind CSS 4, served by Nginx in Docker
  - `nginx.conf` serves the SPA and proxies `/api/` to the backend
- `docker-compose.yml` runs `db`, `backend` and `frontend`; `docker-compose.dev.yml` publishes the database on `127.0.0.1:5432` for local development only
- `docs/` Postman collection and screenshots

## Commands

```bash
docker compose up --build -d          # whole app at http://localhost:8080
docker compose ps                     # db and backend must be "healthy"
cd backend && npm run dev             # API on :3000 (needs the dev compose override)
cd backend && npm run test:api        # 74 API checks; BASE_URL selects the target
cd frontend && npm run dev            # Vite on :5173, proxies /api to :3000
cd frontend && npm run lint && npm run build
```

## Rules

### Backend
- Validate every input (body, query, route params) with a Zod schema from `src/validation/schemas.js`, applied by the `validate` middleware in the route. Controllers read `req.validated`, never `req.body`, `req.params` or `req.query` directly (`req.query` is read-only in Express 5).
- Invalid input must return `400`, never `500`. A `500` is always a bug.
- Use parameterized SQL (`$1`, `$2`, ...). Never build queries with string concatenation.
- Every project and task query must filter by the authenticated user (`req.userId`).
- Never return `password_hash` in a response.
- Status codes: `200`, `201`, `400`, `401`, `404`, `500`. Error body: `{ "message": "...", "errors": [{ "field": "...", "message": "..." }] }`.

### Frontend
- Call the API through the Axios instance in `src/api/axios.js` with the relative base URL `/api`.
- Use Sonner toasts and the custom modal components. Never use `window.alert` or `window.confirm`.
- Style with Tailwind classes. Keep components small and named by responsibility.

### Docker and secrets
- Only port 8080 is published. Do not add `ports` to `db` or `backend` in `docker-compose.yml`.
- Never commit `.env` files. Only `.env.example` files go to Git. Never put secrets in images or source code.

### Project conventions
- All code, comments, UI text, API messages and logs are in English.
- Commits follow Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `chore:`).
- Every change is made on its own branch and merged through a pull request.

## Definition of done

A change is finished only when all of these are true:

1. `npm run test:api` passes with no `500` errors (against `http://localhost:8080/api` for the Docker setup).
2. `docker compose ps` shows `db` and `backend` as `healthy`.
3. The Postman collection in `docs/` runs with no failed test.
4. The behavior was checked in the browser.
5. The README is updated if the change affects setup, ports, endpoints or variables.
