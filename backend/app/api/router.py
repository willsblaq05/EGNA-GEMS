"""
Versioned API aggregation.

Every versioned route hangs off `api_router`. The `/api/v1` prefix is
declared once, here — route modules declare paths relative to it, so
`routes/health.py` says `/health`, not `/api/v1/health`.

Adding a v2 later means creating a second router with `prefix="/api/v2"`
and mounting both. Nothing in v1 is edited, and v1 keeps working while
v2 is being built — which is the entire point of versioning.
"""

from fastapi import APIRouter

from app.api.routes import auth, categories, health, products

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(health.router)
api_router.include_router(categories.router)
api_router.include_router(products.router)
api_router.include_router(auth.router)
