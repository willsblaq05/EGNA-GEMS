"""
EGNA GEMS — FastAPI backend (Phase 1).
Run with:  uvicorn app.main:app --reload
Docs:      http://127.0.0.1:8000/docs
"""

from fastapi import FastAPI

# ---------------------------------------------------------------
# 1. Create the application instance.
#    These values power the OpenAPI metadata and the /docs page.
# ---------------------------------------------------------------
app = FastAPI(
    title="MiniStore API",
    description="Accessories and Jewellery Store API",
    version="1.0.0",
)


# ---------------------------------------------------------------
# 2. Root endpoint — GET /
# ---------------------------------------------------------------
@app.get("/")
def read_root() -> dict[str, str]:
    """Welcome message; confirms the API is reachable."""
    return {"message": "Welcome to EGNA GEMS API"}


# ---------------------------------------------------------------
# 3. Health endpoint — GET /health
#    Used by uptime monitors and Render to check the service is alive.
# ---------------------------------------------------------------
@app.get("/health")
def health_check() -> dict[str, str]:
    """Lightweight liveness probe. No database yet, so no dependencies."""
    return {"status": "ok", "service": "MiniStore API", "version": "1.0.0"}
