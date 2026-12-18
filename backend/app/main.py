from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import app.models  # noqa: F401  (registers every table)
from app.api.admin_users import router as admin_users_router
from app.api.auth import router as auth_router
from app.api.cron import router as cron_router
from app.api.events import router as events_router
from app.api.projects import router as projects_router
from app.api.registrations import router as registrations_router
from app.api.tickets import router as tickets_router
from app.api.users import router as users_router
from app.core.config import settings


app = FastAPI(
    title="Leela API",
    version="0.1.0",
)

app.include_router(auth_router)
app.include_router(users_router)
app.include_router(projects_router)
app.include_router(tickets_router)
app.include_router(registrations_router)
app.include_router(admin_users_router)
app.include_router(cron_router)
app.include_router(events_router)

# The frontend normally reaches the API through its own /api rewrite
# (same origin, no CORS needed). These origins cover direct calls.
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(
        dict.fromkeys(
            [
                settings.FRONTEND_URL.rstrip("/"),
                "http://localhost:3000",
                "http://127.0.0.1:3000",
            ]
        )
    ),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/")
def root():
    return {
        "message": "Leela Backend Running"
    }
