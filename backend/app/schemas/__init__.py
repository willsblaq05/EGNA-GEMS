"""Public request and response schemas for the versioned API."""

from app.schemas.category import CategoryCreate, CategoryRead, CategoryUpdate
from app.schemas.product import (
    PaginatedProducts,
    ProductCreate,
    ProductRead,
    ProductUpdate,
)

__all__ = [
    "CategoryCreate",
    "CategoryRead",
    "CategoryUpdate",
    "PaginatedProducts",
    "ProductCreate",
    "ProductRead",
    "ProductUpdate",
]
