# TaskNova: Professional Workflow Manager

**Documentation (Google Doc):** https://docs.google.com/document/d/18ARxp9npmwYo62XEitDkJFYyJtSLwqh0i9EZtR2mSNw/edit?usp=sharing

## 1. Project Title

**TaskNova: Professional Workflow Manager**

## 2. Project Overview

TaskNova is a professional workflow manager designed to help individuals and small teams organize their daily work into dedicated projects and folders. It solves the problem of scattered tasks and missed deadlines by providing a structured workspace with a project sidebar, priority levels, and status tracking. The target users are students, software developers, and professionals. In a general usage scenario, a user logs in, creates project folders in the sidebar, and manages tasks with specific deadlines and statuses inside the main workspace.

## 3. Target Users

Software engineering students, IT professionals, project teams, and individual users seeking an agile productivity tool.

## 4. Core Functionalities

1. User can register and log in to access their personal workspace.
2. User can create and delete projects/folders in the sidebar to organize their tasks.
3. User can create a new task within a selected project (with title, description, priority, and deadline).
4. User can update the status or details of a task (e.g., Backlog, To Do, In Progress, Done).
5. User can filter tasks by status or priority level, and delete tasks.

## 5. Non-Functional Requirements

- **Language:** The entire project is written in JavaScript (Node.js on the backend, React on the frontend).
- **Code readability and maintainability:** The code follows a modular structure (separate folders for routes, controllers, middleware and configuration), uses meaningful names and is committed in small, descriptive steps.
- **Input validation:** All user input is validated on the client side (forms) and on the server side (API) before being processed or stored. The server uses [Zod](https://zod.dev/) schemas for request bodies, query strings and route parameters, so invalid data types or identifiers return `400 Bad Request` and never reach the database.
- **Error handling:** The backend uses `try/catch`, a central error handler (malformed JSON returns `400`, unknown routes return `404`) and correct HTTP status codes (200, 201, 400, 401, 404, 500). The frontend shows clear feedback to the user through toast notifications and never uses `window.alert` or `window.confirm`.
- **Responsive UI:** The login and registration pages adapt to different screen sizes using Tailwind CSS. The dashboard (sidebar and task board) is designed for desktop screens and is not fully adapted to small mobile screens.
- **Basic security:** Passwords are hashed with `bcryptjs`, authentication uses JSON Web Tokens (JWT), protected routes require a valid token, SQL queries are parameterized to prevent SQL injection, and secrets are stored in environment variables (`.env`) that are never committed to the repository. In Docker, only the Nginx container is reachable from the host; the backend and the database are not exposed.
- **Docker support:** The whole application (frontend, backend and database) runs in containers orchestrated with Docker Compose. Nginx is the single entry point (port 8080) and acts as a reverse proxy for the API.
- **GitHub repository:** The source code is hosted in a public GitHub repository, with frequent commits and a Kanban project board.
- **Markdown documentation:** The project is documented in this `README.md` and in a companion Google Doc.

## 6. Technology Stack

| Layer                | Technology                                                                                                                      |
| :------------------- | :------------------------------------------------------------------------------------------------------------------------------ |
| **Frontend**         | React (Vite), Tailwind CSS, React Router DOM, Axios, Sonner (toast notifications), Lucide React (icons)                         |
| **Backend**          | Node.js, Express.js, `pg` (PostgreSQL client), `bcryptjs`, `jsonwebtoken`, `zod`, `cors`, `dotenv`                              |
| **Database**         | PostgreSQL                                                                                                                      |
| **DevOps and tools** | Docker, Docker Compose, Nginx (static files and reverse proxy), Git, GitHub (repository and Project board), Postman (API tests) |

## 7. System Architecture

TaskNova follows a classic three-tier architecture: a React single-page application (frontend), a REST API built with Express (backend) and a PostgreSQL relational database. The three tiers run as separate containers orchestrated with Docker Compose. Nginx is the only entry point: it serves the React application and forwards every request under `/api/` to the backend through the internal Docker network.

```mermaid
flowchart LR
    U[User's browser] -->|"HTTP :8080<br/>(only published port)"| F[Frontend container<br/>Nginx + React SPA]
    F -->|"/api/* reverse proxy<br/>internal network :3000"| B[Backend container<br/>Node.js + Express]
    B -->|"SQL via pg :5432<br/>internal network"| D[(PostgreSQL)]
```

| Aspect             | Description                                                                                                                                                                                                                                                                         |
| :----------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Frontend**       | React SPA built with Vite and styled with Tailwind CSS. React Router handles the pages (`/login`, `/register`, `/`). The compiled static files are served by Nginx, which falls back to `index.html` so deep links work.                                                            |
| **Backend**        | Express REST API organized in `routes/`, `controllers/`, `middleware/`, `validation/` and `config/`. Zod schemas in `validation/` are applied by a `validate` middleware before the controllers run. Controllers hold the business logic and use parameterized SQL queries.         |
| **Database**       | PostgreSQL 16 with three related tables (see section 8). The schema is created automatically on first start through `docker-entrypoint-initdb.d`. The port is not published to the host.                                                                                            |
| **Communication**  | The browser only talks to Nginx (`http://localhost:8080`). Requests to `/api/` are proxied to the backend, so the frontend uses the relative address `/api` and no cross-origin requests happen. In development, the Vite dev server proxies `/api` to the backend in the same way. |
| **Authentication** | Passwords are hashed with `bcryptjs`. On login the server issues a signed JWT (7 days). The frontend stores it in `localStorage` and an Axios interceptor sends it in the `Authorization: Bearer` header. A `protect` middleware validates it on every private route.               |
| **Authorization**  | Every project and task query is filtered by the authenticated user, so users can only access their own data.                                                                                                                                                                        |
| **Deployment**     | Docker Compose runs three containers (`db`, `backend`, `frontend`). The database uses a named volume and a health check; the backend has its own health check and starts only after the database is healthy; the frontend starts after the backend. Only port 8080 is published.    |

### Main modules

| Module                                                  | Responsibility                                                                         |
| :------------------------------------------------------ | :------------------------------------------------------------------------------------- |
| `AuthContext` / `useAuth`                               | Shares the logged-in user and the login, register and logout functions                 |
| `ProtectedRoute`                                        | Redirects unauthenticated users to `/login`                                            |
| `Sidebar`                                               | Lists, creates, selects and deletes projects                                           |
| `TaskBoard`                                             | Toolbar (search and filters) and task list with create, edit, status change and delete |
| `Modal` family                                          | Custom modals (`Modal`, `ConfirmModal`, `CreateProjectModal`, `TaskModal`)             |
| `authController`, `projectController`, `taskController` | Backend business logic                                                                 |
| `validation/schemas.js`, `middleware/validate.js`       | Server-side validation of body, query and route parameters (Zod)                       |

## 8. Data Model

The application uses a relational PostgreSQL database with three entities. A user owns many projects, and a project contains many tasks. Deleting a project or a user removes the dependent records (`ON DELETE CASCADE`).

```mermaid
erDiagram
    USERS ||--o{ PROJECTS : owns
    PROJECTS ||--o{ TASKS : contains

    USERS {
        int id PK
        varchar name
        varchar email UK
        varchar password_hash
        timestamp created_at
    }
    PROJECTS {
        int id PK
        int user_id FK
        varchar name
        timestamp created_at
    }
    TASKS {
        int id PK
        int project_id FK
        varchar title
        text description
        varchar status
        varchar priority
        date deadline
        timestamp created_at
    }
```

| Entity     | Key fields                                                                                                                                                           |
| :--------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `users`    | `id`, `name`, `email` (unique), `password_hash`, `created_at`                                                                                                        |
| `projects` | `id`, `user_id` (FK), `name`, `created_at`                                                                                                                           |
| `tasks`    | `id`, `project_id` (FK), `title`, `description`, `status` (`backlog`, `todo`, `in_progress`, `done`), `priority` (`low`, `medium`, `high`), `deadline`, `created_at` |

## 9. API Scope

All endpoints are prefixed with `/api`. Every endpoint except register, login and the health checks requires the header `Authorization: Bearer <token>`.

| Method | Endpoint                     | Description                                                       | Auth |
| :----- | :--------------------------- | :---------------------------------------------------------------- | :--- |
| GET    | `/health`                    | Liveness check: confirms the API process is running               | No   |
| GET    | `/health/db`                 | Readiness check: confirms the API can query the database          | No   |
| POST   | `/auth/register`             | Register a new user                                               | No   |
| POST   | `/auth/login`                | Log in and receive a JWT                                          | No   |
| GET    | `/auth/me`                   | Get the authenticated user                                        | Yes  |
| GET    | `/projects`                  | List the user's projects                                          | Yes  |
| POST   | `/projects`                  | Create a project                                                  | Yes  |
| DELETE | `/projects/:id`              | Delete a project and its tasks                                    | Yes  |
| GET    | `/projects/:projectId/tasks` | List tasks of a project (filters: `status`, `priority`, `search`) | Yes  |
| POST   | `/projects/:projectId/tasks` | Create a task in a project                                        | Yes  |
| PUT    | `/tasks/:id`                 | Update a task (partial update)                                    | Yes  |
| DELETE | `/tasks/:id`                 | Delete a task                                                     | Yes  |

Invalid input (wrong data types, malformed identifiers such as `1.5` or `abc`, missing fields, unknown values) is rejected with `400 Bad Request`. The JSON body has a general `message` and, for validation errors, an `errors` list with the field and the reason:

```json
{
  "message": "Invalid status",
  "errors": [{ "field": "status", "message": "Invalid status" }]
}
```

### Health checks

Both endpoints are public (no JWT required).

| Endpoint             | Purpose                                                            | Healthy response                                            | Unhealthy response                  |
| :------------------- | :----------------------------------------------------------------- | :---------------------------------------------------------- | :---------------------------------- |
| `GET /api/health`    | Liveness: the API process is running. Does not touch the database. | `200` `{"status":"ok","message":"TaskNova API is running"}` | No response (the process is down)   |
| `GET /api/health/db` | Readiness: the API can run a query against PostgreSQL.             | `200` `{"status":"ok","dbTime":"2026-12-29T02:37:54.238Z"}` | `500` (the database is unreachable) |

```bash
curl http://localhost:8080/api/health
curl http://localhost:8080/api/health/db
```

Docker Compose uses `GET /api/health` as the health check of the `backend` container, and the `frontend` container only starts after the backend is healthy.

### Postman collection

The collection [`docs/TaskNova.postman_collection.json`](docs/TaskNova.postman_collection.json) covers every endpoint (17 requests, 48 tests). Import it into Postman and run it with **Run collection**:

- The `baseUrl` variable defaults to `http://localhost:8080/api`.
- `Register` and `Login` extract the JWT from the response and store it in `{{token}}`. The collection uses it as a Bearer token for all other requests.
- `projectId` and `taskId` are stored automatically and reused by the next requests.
- Every request has test scripts that validate the status code, the JSON body and the returned fields.
- A folder of error cases checks the `400` and `401` responses, and a final folder deletes the data created by the run.

---

## 10. Project Management Plan

- **GitHub repository:** https://github.com/rafael17cordeiro/tasknova
- **GitHub Project board:** https://github.com/users/rafael17cordeiro/projects/5/views/1

### Milestones

| Milestone                    | Tag  | Scope                                                                                                                                  |
| :--------------------------- | :--- | :------------------------------------------------------------------------------------------------------------------------------------- |
| M1: Initialization           | `C0` | Concept, requirements, technology stack, repository and Kanban board                                                                   |
| M2: Backend                  | `M2` | Express server, PostgreSQL in Docker, relational schema, JWT authentication, REST endpoints for projects and tasks, Postman collection |
| M3: Frontend                 | `M3` | React SPA with Tailwind theme, login/register, sidebar, task board, custom modals, validation and toast feedback                       |
| M4: DevOps and documentation | `M4` | Dockerfiles, Docker Compose, clean-clone test and final documentation                                                                  |

### Branch strategy

During the milestones, development was done on the `main` branch with small, frequent commits following the Conventional Commits style (`feat:`, `fix:`, `docs:`, `refactor:`, `chore:`). Each completed milestone is marked with an annotated Git tag, so every delivery stage can be inspected in the history.

After the first delivery, each review fix was developed on its own branch and merged through a pull request:

| Branch (pull request)           | Change                                                                                  |
| :------------------------------ | :-------------------------------------------------------------------------------------- |
| `fix/server-validation` (#1)    | Server-side validation with Zod, central error handler and automated API tests          |
| `fix/docker-nginx-proxy` (#2)   | Nginx reverse proxy for the API, no published database or backend ports, simpler `.env` |
| `docs/node-postman-health` (#3) | Node.js version, complete Postman collection and health check documentation             |
| `docs/ai-usage` (#4)            | AI usage documentation, `CLAUDE.md` and validation test evidence                        |
| `chore/english-only` (#5)       | Remaining Portuguese comments, messages and test labels translated to English           |

### Task breakdown

Work was tracked on the Kanban board (`Todo`, `In Progress`, `Done`) with one card per task, grouped by milestone (M0 to M4).

## 11. Testing

### Backend API

Two complementary suites test the API:

1. **Postman collection** ([`docs/TaskNova.postman_collection.json`](docs/TaskNova.postman_collection.json)): 17 requests and 48 test assertions that follow a complete user flow (register, login, projects, tasks, error cases, cleanup). The JWT is extracted automatically from the `Register` and `Login` responses.
2. **Automated validation suite** (`backend/tests/api-validation.mjs`): 74 checks that send valid and invalid data (wrong types, malformed identifiers, missing fields, ownership rules) and verify the expected status codes. It also verifies that no request ever returns `500`.

With the application running, run the automated suite from the `backend` folder:

```bash
npm run test:api
```

By default it calls `http://localhost:3000/api`. To test the Docker setup through Nginx, set `BASE_URL` (PowerShell: `$env:BASE_URL = "http://localhost:8080/api"`).

### Frontend

The frontend was tested manually in the browser, following each core functionality end to end (registration, login, project and task management, filters and logout).

### Example test cases

| #   | Test case                                                | Expected result                                     | Result |
| :-- | :------------------------------------------------------- | :-------------------------------------------------- | :----- |
| 1   | Register with a new email                                | `201`, user and token returned                      | Passed |
| 2   | Register with an existing email                          | `400`, `Email already registered`                   | Passed |
| 3   | Login with wrong password                                | `401`, `Invalid credentials`                        | Passed |
| 4   | `GET /auth/me` without token                             | `401`, `Not authorized: token missing`              | Passed |
| 5   | Create a project with an empty name                      | `400`, name required                                | Passed |
| 6   | Delete a project that does not exist                     | `404`, `Project not found`                          | Passed |
| 7   | Update a task with an invalid status                     | `400`, `Invalid status`                             | Passed |
| 8   | Filter tasks by `priority=high`                          | Only high-priority tasks returned                   | Passed |
| 9   | Submit the login form with empty fields                  | Validation messages, no request sent                | Passed |
| 10  | Delete a project that has tasks                          | Project and its tasks removed (`ON DELETE CASCADE`) | Passed |
| 11  | Reload the page while logged in                          | Session is kept                                     | Passed |
| 12  | Clone the repository and run `docker compose up --build` | Application works at `http://localhost:8080`        | Passed |
| 13  | `DELETE /projects/1.5` (invalid identifier)              | `400`, nothing is deleted                           | Passed |
| 14  | Register with wrong data types (for example `name: 5`)   | `400`, no `500` error                               | Passed |
| 15  | Open `http://localhost:3000` from the host (Docker)      | Connection refused (backend is not published)       | Passed |
| 16  | `GET /api/health/db` through Nginx                       | `200`, `status: ok`                                 | Passed |

### Limitations of the testing

The automated suite covers the API validation only, and it has to be started manually against a running server. There are no frontend tests and no CI pipeline. Adding Vitest with React Testing Library and a GitHub Actions workflow is listed under future improvements.

## 12. Deployment & Execution

### Requirements

| Tool                                                                                        | Purpose                                       | Required |
| :------------------------------------------------------------------------------------------ | :-------------------------------------------- | :------- |
| [Git](https://git-scm.com/)                                                                 | Clone the repository                          | Yes      |
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) (includes Docker Compose) | Run the whole application                     | Yes      |
| [Node.js](https://nodejs.org/) 22 LTS (minimum 20.19)                                       | Only for the development setup without Docker | No       |

### Option A: run everything with Docker (recommended)

**1. Start Docker Desktop** and wait until it is running.

**2. Clone the repository**

```bash
git clone https://github.com/rafael17cordeiro/tasknova.git
cd tasknova
```

**3. Create the environment file**

macOS / Linux:

```bash
cp .env.example .env
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Open `.env` and replace the placeholder values:

| Variable            | What to put                        |
| :------------------ | :--------------------------------- |
| `POSTGRES_PASSWORD` | Any password (replace `change_me`) |
| `JWT_SECRET`        | A long random string (see below)   |

To generate a random `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

(Without Node.js, any random string of 40 or more characters works.)

**4. Build and start**

```bash
docker compose up --build
```

The first run downloads images and compiles the frontend, which takes a few minutes. The application is ready when the log shows:

```text
tasknova-backend | Server running on port 3000
tasknova-backend | Database connection established successfully
```

**5. Open the application**

| Service                | URL                              |
| :--------------------- | :------------------------------- |
| Application (frontend) | http://localhost:8080            |
| REST API (via Nginx)   | http://localhost:8080/api        |
| Health check           | http://localhost:8080/api/health |

Only port 8080 is published. The backend (port 3000) and PostgreSQL (port 5432) are reachable only inside the Docker network, through Nginx.

To check that all containers are healthy:

```bash
docker compose ps
```

Create an account on the registration page and start using it. No data is preloaded.

**6. Stop the application**

```bash
docker compose down
```

This keeps the database data. To also delete the database volume (all users, projects and tasks):

```bash
docker compose down -v
```

To run in the background, use `docker compose up -d --build`.

### Environment variables

Root `.env` (read by Docker Compose):

| Variable            | Description                                  |
| :------------------ | :------------------------------------------- |
| `POSTGRES_USER`     | Database user                                |
| `POSTGRES_PASSWORD` | Database password                            |
| `POSTGRES_DB`       | Database name                                |
| `JWT_SECRET`        | Secret used to sign tokens (long and random) |
| `JWT_EXPIRES_IN`    | Token lifetime (for example `7d`)            |

The remaining backend settings (`PORT`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`) are set by `docker-compose.yml` from these variables, so no other file needs to be edited. The frontend needs no environment variables: it calls the relative address `/api`, which Nginx forwards to the backend.

The database schema (`backend/sql/schema.sql`) is created automatically the first time the database starts.

### Option B: development setup (backend and frontend outside Docker)

Only the database runs in Docker. Requires Node.js 22 LTS (minimum 20.19). Version 22 is also set in `.nvmrc`.

**1. Start the database**

The normal `docker-compose.yml` does not publish the database port. For development, add the override file, which publishes it **only on your own computer** (`127.0.0.1:5432`):

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d db
```

This needs the root `.env` from Option A, step 3.

**2. Backend** (terminal 1)

Copy `backend/.env.example` to `backend/.env`. Set `DB_HOST=localhost`, `DB_PORT=5432`, `DB_PASSWORD` to the same value as `POSTGRES_PASSWORD` in the root `.env`, and a `JWT_SECRET`. Then:

```bash
cd backend
npm install
npm run dev
```

The log must show `Server running on port 3000` and `Database connection established successfully`.

**3. Frontend** (terminal 2)

```bash
cd frontend
npm install
npm run dev
```

No `.env` file is needed. The Vite dev server proxies `/api` to `http://localhost:3000`, which mirrors what Nginx does in Docker.

The development frontend runs at http://localhost:5173 and the API at http://localhost:3000/api.

**4. Run the automated API tests** (optional, with the backend running)

```bash
cd backend
npm run test:api
```

To stop the database: `docker compose -f docker-compose.yml -f docker-compose.dev.yml down`.

### Troubleshooting

| Problem                                                               | Cause                                                  | Solution                                                                         |
| :-------------------------------------------------------------------- | :----------------------------------------------------- | :------------------------------------------------------------------------------- |
| `failed to connect to the docker API`                                 | Docker Desktop is not running                          | Open Docker Desktop and retry                                                    |
| `The "POSTGRES_PASSWORD" variable is not set`                         | The root `.env` is missing or misnamed                 | Create `.env` next to `docker-compose.yml` (see step 3)                          |
| `Database is uninitialized and superuser password is not specified`   | Empty `POSTGRES_PASSWORD`                              | Fill it in `.env`, then run `docker compose down -v` and start again             |
| `port is already allocated` (8080, or 5432 in the development setup)  | Another program uses the port                          | Stop that program, or change the left side of the port mapping                   |
| The page loads but API calls return `502 Bad Gateway`                 | The backend container is not running or not healthy    | Run `docker compose ps` and `docker compose logs backend`                        |
| `Failed to connect to the database` when running `npm run dev`        | The database port is not published in the normal setup | Start the database with the `docker-compose.dev.yml` override (Option B, step 1) |
| `http://localhost:3000` or port 5432 does not respond in Docker       | Expected: these ports are not published                | Use `http://localhost:8080/api`; for development use the override file           |
| Tables are missing after editing `schema.sql`                         | The schema only runs on the first start                | Run `docker compose down -v` and start again (this deletes the data)             |
| `password authentication failed` after changing the database password | The existing volume keeps the old password             | Run `docker compose down -v` and start again                                     |

### Deployment target

The application is delivered as Docker containers and runs on any machine with Docker. No cloud hosting was used.

## 13. Final Documentation

### Purpose

TaskNova helps individuals and small teams organize their work into projects and tasks, with priorities, deadlines and statuses, in a single, clean workspace.

### Features

- User registration and login with JWT authentication
- Private workspace per user (users only see their own data)
- Create and delete projects in a sidebar
- Create, edit and delete tasks with title, description, priority, status and deadline
- Quick status change directly from the task list
- Search by title and filters by status and priority
- Overdue deadlines highlighted
- Custom modals and toast notifications (no `alert` or `confirm`)
- Client-side validation and server-side validation with Zod (invalid input returns `400`)
- Nginx reverse proxy: a single published port, with the backend and database kept private
- Health check endpoints and a Postman collection with automated test scripts
- Full application in Docker with a single command

### Screenshots

| Login                                | Register                                   |
| :----------------------------------- | :----------------------------------------- |
| ![Login](docs/screenshots/login.png) | ![Register](docs/screenshots/register.png) |

| Dashboard                                    | Filters                                  |
| :------------------------------------------- | :--------------------------------------- |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Filters](docs/screenshots/filters.png) |

| Project modal                                        | Task modal                                     |
| :--------------------------------------------------- | :--------------------------------------------- |
| ![Project modal](docs/screenshots/project-modal.png) | ![Task modal](docs/screenshots/task-modal.png) |

### Limitations

- Automated tests cover only the API validation; there are no frontend tests and no CI pipeline.
- The JWT is stored in `localStorage`, which is exposed to XSS attacks; `httpOnly` cookies would be more secure.
- No password recovery, email verification or login rate limiting.
- No project renaming and no pagination of tasks.
- The dashboard is optimized for desktop screens; the fixed-width sidebar is not adapted to mobile devices.
- The application runs over HTTP only; a production deployment would need HTTPS.
- The interface language is fixed (no internationalization).

### Future improvements

- Frontend tests (Vitest, React Testing Library), broader API tests and a CI pipeline with GitHub Actions
- Kanban drag-and-drop view and task pagination
- Shared projects and role-based access for teams
- Password reset by email and rate limiting
- Dark mode toggle
- Deployment to a cloud provider with HTTPS
- Fully responsive dashboard (collapsible sidebar on small screens)

## 14. AI-Assisted Development

An AI assistant (Claude) was used as a pair-programming and review assistant. The developer ran, tested and committed every change. The repository contains a [`CLAUDE.md`](CLAUDE.md) configuration file with the project rules, and [`docs/AI-USAGE.md`](docs/AI-USAGE.md) explains how the assistant was used and shows a verified example (server-side validation: 27 of 74 checks passing with 14 server errors before the fix, 74 of 74 with none after).
