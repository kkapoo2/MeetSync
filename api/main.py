from fastapi import FastAPI

app = FastAPI(
    title="MeetSync API",
    description="우리의 약속, 더 쉽고 완벽하게.",
    version="0.1.0",
)


@app.get("/")
async def root():
    return {"message": "Welcome to MeetSync!"}


@app.get("/health")
async def health_check():
    return {"status": "ok"}