"""Versioned category catalogue endpoints."""

from fastapi import APIRouter, Depends, status
from sqlmodel import Session

from app.dependencies.auth import require_admin_write
from app.db.session import get_session
from app.schemas.category import CategoryCreate, CategoryRead, CategoryUpdate
from app.services import categories as category_service

router = APIRouter(prefix="/categories", tags=["categories"])


@router.get("", response_model=list[CategoryRead], summary="List categories")
def list_categories(session: Session = Depends(get_session)) -> list[CategoryRead]:
    return category_service.list_categories(session)


@router.get("/{slug}", response_model=CategoryRead, summary="Get a category")
def get_category(slug: str, session: Session = Depends(get_session)) -> CategoryRead:
    return category_service.get_category_by_slug(session, slug)


@router.post(
    "",
    response_model=CategoryRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create a category (administrator only)",
    description=(
        "Requires an active administrator session, an allowed Origin, and a valid "
        "X-CSRF-Token header."
    ),
    dependencies=[Depends(require_admin_write)],
)
def create_category(
    payload: CategoryCreate,
    session: Session = Depends(get_session),
) -> CategoryRead:
    return category_service.create_category(session, payload)


@router.patch(
    "/{category_id}",
    response_model=CategoryRead,
    summary="Update a category (administrator only)",
    description=(
        "Requires an active administrator session, an allowed Origin, and a valid "
        "X-CSRF-Token header."
    ),
    dependencies=[Depends(require_admin_write)],
)
def update_category(
    category_id: int,
    payload: CategoryUpdate,
    session: Session = Depends(get_session),
) -> CategoryRead:
    return category_service.update_category(session, category_id, payload)


@router.delete(
    "/{category_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a category (administrator only)",
    description=(
        "Requires an active administrator session, an allowed Origin, and a valid "
        "X-CSRF-Token header. Deletion is rejected while products reference the category."
    ),
    dependencies=[Depends(require_admin_write)],
)
def delete_category(
    category_id: int,
    session: Session = Depends(get_session),
) -> None:
    category_service.delete_category(session, category_id)
