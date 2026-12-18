# Leela

**Leela** is a Jira-inspired project and issue-tracking application designed to support team collaboration, ticket management, and role-based workflows.

## Features

- **User authentication:** Registration and login with role-based access control.
- **User approval:** New registrations can be managed through an approval workflow.
- **Ticket management:** Create, view, update, and manage tickets.
- **Role-based assignments:** Ticket assignment follows role and department permissions.
- **Team collaboration:** Organize work around teams and departments.
- **Team calendar:** Meetings, build sessions, field tests, competitions and
  more, filtered by category, alongside ticket deadlines.
- **Installable:** Leela is a progressive web app; install it from the browser
  (Settings > App explains how on each device).
- **Persistent storage:** PostgreSQL database managed using SQLAlchemy and Alembic.
- **Modern interface:** Responsive frontend built with Next.js, TypeScript, and Tailwind CSS.

## Tech Stack

### Frontend
- Next.js with App Router
- TypeScript
- Tailwind CSS
- React

### Backend
- Python
- FastAPI
- SQLAlchemy
- Alembic
- Pydantic

### Database and Infrastructure
- PostgreSQL
- Supabase (hosted PostgreSQL)
- Vercel (frontend and backend, as two projects)

## Project Structure

```text
leela/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── models/
│   │   └── ...
│   ├── alembic/
│   ├── requirements.txt
│   └── ...
├── frontend/
│   ├── app/
│   ├── components/
│   ├── public/
│   ├── package.json
│   └── ...
└── README.md
```

The exact directory structure may evolve as the application develops.

## Prerequisites

Install the following before running the application locally:

- Python 3.12 or newer
- Node.js and npm
- Access to a PostgreSQL database
- Git

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/nrynmish/leela.git
cd leela
```

### 2. Configure the Backend

Navigate to the backend directory:

```bash
cd backend
```

Create and activate a virtual environment:

```bash
python3 -m venv .venv
source .venv/bin/activate
```

Install the Python dependencies (including the test tools):

```bash
pip install -r requirements-dev.txt
```

Copy `backend/.env.example` to `backend/.env` and fill it in. For local
development over plain http, also set `COOKIE_SECURE=false`, or the browser
will not send the session cookie.

**Important:** Never commit `.env` files, database credentials, API keys, or production secrets.

### 3. Run Database Migrations

With the virtual environment activated and the database configuration set, run:

```bash
alembic upgrade head
```

This applies the available Alembic migrations to the configured database.

Then create the first admin account (it prompts for the password):

```bash
python -m app.cli create-user --role admin --roll-no ADMIN/001 \
  --name "Your Name" --email you@example.com --department Software
```

Everyone else signs up at `/register`, and an admin approves them on the People page.

**Database warning:** Verify the target database before running migrations. If your local configuration points to the production Supabase database, migration commands will affect that database.

### 4. Start the Backend

From the `backend/` directory, run:

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

The backend should be available at:

- API base: `http://127.0.0.1:8000`
- Interactive API documentation: `http://127.0.0.1:8000/docs`
- Health endpoint, if enabled: `http://127.0.0.1:8000/health`

### 5. Configure the Frontend

Open a separate terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Copy `frontend/.env.example` to `frontend/.env.local`:

```dotenv
API_URL=http://127.0.0.1:8000
```

The browser only talks to the Next.js app; it forwards `/api/*` to `API_URL`.

### 6. Start the Frontend

From `frontend/`, run:

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

## Development Commands

### Frontend

Run the development server:

```bash
npm run dev
```

Build the production frontend:

```bash
npm run build
```

Start the production server after building:

```bash
npm run start
```

Run the configured lint command:

```bash
npm run lint
```

### Backend

Start the development server:

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Apply database migrations:

```bash
alembic upgrade head
```

Run the tests against a disposable database (every table in it is dropped):

```bash
TEST_DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/leela_test pytest
```

Generate a migration after making supported model changes:

```bash
alembic revision --autogenerate -m "describe your change"
```

Review generated migration files before applying them.

## Authentication and Permissions

- New accounts are created as pending members; an admin approves or rejects
  them. Pending and rejected accounts can't sign in or use the API.
- Sessions: a 15-minute access token kept in memory, and a refresh token in an
  httpOnly cookie that is rotated on every use and stored server-side. Signing
  out revokes it; Settings has "Sign out everywhere". Reusing an old refresh
  token signs that user out on every device.
- Admins do everything. Heads create tickets, edit and re-date the tickets they
  created, assign members of their own department, and review submitted work.
  Members see the tickets assigned to them and submit them for review.
- Only admins change a ticket's status directly (for example by dragging it on
  the board); otherwise status follows the review flow.
- Calendar events are for everyone, one department, or heads and admins.
  Members see events for everyone and their own department; heads also see the
  leads-only ones. Heads add events (department events only for their own
  department) and change the ones they added; admins see and change all.

The backend enforces all of this; the frontend only hides what you can't do.

## Environment Variables

| Variable | Where | Purpose |
|---|---|---|
| `DATABASE_URL` | backend | PostgreSQL connection string (`postgres://` or `postgresql://`) |
| `JWT_SECRET_KEY` | backend | Signs access and refresh tokens. Long and random. |
| `CRON_SECRET` | backend | Authenticates the daily Vercel Cron job (16+ random characters) |
| `FRONTEND_URL` | backend | Optional. Frontend origin, for CORS on direct API calls |
| `COOKIE_SECURE` | backend | Set to `false` only for local http development |
| `API_URL` | frontend | Backend base URL that `/api/*` is forwarded to |

## Deployment (Vercel + Supabase)

Both apps deploy to Vercel from this repository, as two projects.

**Backend project**

1. New Vercel project from this repo, **Root Directory** `backend`.
   Vercel detects FastAPI; `pyproject.toml` points it at `app.main:app`.
2. Environment variables: `DATABASE_URL`, `JWT_SECRET_KEY`, `CRON_SECRET`.
   For `DATABASE_URL` use Supabase's pooler connection string
   (Project Settings → Database → Connection string → Transaction pooler,
   port 6543). The direct connection is IPv6-only and won't connect.
3. `vercel.json` runs functions in Mumbai (`bom1`), next to the Supabase
   database, and schedules `/cron/expire-overdue-tickets` daily at 00:00 IST.
   Overdue tickets are also expired whenever the ticket list loads.

**Frontend project**

1. New Vercel project from this repo, **Root Directory** `frontend`.
2. Environment variable `API_URL` = the backend project's URL
   (for example `https://leela-api.vercel.app`).

**Database migrations**

Migrations don't run on deploy. Run them yourself against Supabase before
deploying a change that needs them:

```bash
cd backend
DATABASE_URL='postgresql://…pooler.supabase.com:6543/postgres' alembic upgrade head
```

Back up first (`pg_dump`): the free Supabase plan has no backups.

## Contributing

1. Create a branch for your change.
2. Keep changes focused and review the diff before committing.
3. Test the affected frontend or backend functionality.
4. Avoid committing secrets, local environment files, or generated artifacts.
5. Use descriptive commit messages.

## License

No license has been specified in this repository. All rights and permissions remain subject to the repository owner's applicable terms unless a license is added.
