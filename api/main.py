from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

from api.db import async_engine, get_db
from api.routers import (
    meeting,
    member,
    dashboard,
    vote,
    availability,
    location,
    halfway,
    confirmation,
)

from fastapi.middleware.cors import CORSMiddleware
from api.config import settings


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield
    await async_engine.dispose()


app = FastAPI(
    title="MeetSync API",
    description="우리의 약속, 더 쉽고 완벽하게.",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(member.router)
app.include_router(meeting.router)
app.include_router(dashboard.router)
app.include_router(vote.router)
app.include_router(availability.router)
app.include_router(location.router)
app.include_router(halfway.router)
app.include_router(confirmation.router)

@app.get("/")
async def root():
    return {"message": "Welcome to MeetSync!"}


@app.get("/health", tags=["Health"])
async def health_check():
    return {"status": "ok"}


@app.get("/health/db", tags=["Health"])
async def database_health_check(
    db: AsyncSession = Depends(get_db),
):
    try:
        await db.execute(text("SELECT 1"))

        return {
            "status": "ok",
            "database": "connected",
        }

    except SQLAlchemyError:
        raise HTTPException(
            status_code=503,
            detail="Database connection failed",
        )