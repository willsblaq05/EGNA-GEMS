"""
Model registry — Alembic's import switch.

Alembic's autogenerate only sees tables whose defining module has
been imported. If a model is defined but never imported here,
`alembic revision --autogenerate` will report "No changes detected"
against a database that does not contain that table — which looks
exactly like success and is the single most common Alembic + SQLModel
failure.

So: every model file is imported below, and nothing else in the
codebase should import models directly except this file and the
routes/services that query them.
"""

from app.models.category import Category
from app.models.admin_user import AdminUser
from app.models.admin_session import AdminSession
from app.models.auth_rate_limit import AuthRateLimit
from app.models.cloudinary_cleanup_task import CloudinaryCleanupTask
from app.models.product import Product
from app.models.product_image import ProductImage

__all__ = [
    "AdminSession",
    "AdminUser",
    "AuthRateLimit",
    "Category",
    "CloudinaryCleanupTask",
    "Product",
    "ProductImage",
]

# Both models reference each other by string ("Product" inside
# Category.products, "Category" inside Product.category). Pydantic
# cannot resolve those until both classes exist — which is only true
# here, at the bottom of this file.
#
# `model_rebuild(force=True)` is the current Pydantic v2 API. The
# older `update_forward_refs(Product=Product)` is deprecated in
# pydantic 2.14 and now raises TypeError the moment you pass it any
# keyword at all. Called from *this* module, rebuild also picks up
# the caller's frame namespace, so both names are already in scope.
Category.model_rebuild(force=True)
Product.model_rebuild(force=True)
ProductImage.model_rebuild(force=True)
