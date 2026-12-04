from io import BytesIO

from fastapi.testclient import TestClient
from PIL import Image
import pytest
from sqlalchemy.exc import SQLAlchemyError
from sqlmodel import select

from app.core.security import hash_password
from app.db.session import get_session
from app.integrations.cloudinary import CloudinaryAsset, CloudinaryOperationError
from app.models import AdminUser, Category, CloudinaryCleanupTask, Product, ProductImage


ORIGIN = "http://localhost:5173"
PASSWORD = "a sufficiently long admin passphrase"


def _session_override(session):
    def override():
        yield session

    return override


def _png_bytes(color="gold"):
    stream = BytesIO()
    Image.new("RGB", (40, 30), color).save(stream, format="PNG")
    return stream.getvalue()


def _prepare_catalogue(db_session):
    category = Category(name="Rings", slug="rings")
    admin = AdminUser(email="owner@example.com", password_hash=hash_password(PASSWORD))
    db_session.add_all([category, admin])
    db_session.commit()
    product = Product(
        name="Gold ring",
        slug="gold-ring",
        description="A polished gold ring.",
        price="125.40",
        category_id=category.id,
    )
    db_session.add(product)
    db_session.commit()
    db_session.refresh(product)
    return product, admin


def _login(client, app, db_session):
    app.dependency_overrides[get_session] = _session_override(db_session)
    response = client.post(
        "/api/v1/auth/login",
        headers={"Origin": ORIGIN},
        json={"email": "owner@example.com", "password": PASSWORD},
    )
    assert response.status_code == 200
    return {"Origin": ORIGIN, "X-CSRF-Token": response.json()["csrf_token"]}


def _mock_upload(monkeypatch):
    uploaded = []

    def upload(data, *, public_id):
        uploaded.append((data, public_id))
        return CloudinaryAsset(
            public_id=public_id,
            secure_url=f"https://res.cloudinary.com/test/image/upload/{public_id}.png",
            width=40,
            height=30,
        )

    monkeypatch.setattr("app.services.product_images.upload_image", upload)
    return uploaded


def _upload(client, product_id, headers, payloads=None):
    payloads = payloads or [_png_bytes()]
    files = [
        ("files", (f"client-name-{index}.png", payload, "image/png"))
        for index, payload in enumerate(payloads)
    ]
    return client.post(
        f"/api/v1/products/{product_id}/images",
        headers=headers,
        files=files,
    )


def test_upload_multiple_images_and_public_catalogue_gallery(
    client, app, db_session, monkeypatch
):
    product, _ = _prepare_catalogue(db_session)
    headers = _login(client, app, db_session)
    uploaded = _mock_upload(monkeypatch)
    monkeypatch.setattr("app.services.product_images.delete_image", lambda public_id: None)

    response = _upload(client, product.id, headers, [_png_bytes(), _png_bytes("silver")])

    assert response.status_code == 201
    images = response.json()
    assert len(images) == 2
    assert [image["display_order"] for image in images] == [0, 1]
    assert [image["is_primary"] for image in images] == [True, False]
    assert len(uploaded) == 2
    assert all("client-name" not in public_id for _, public_id in uploaded)

    listed = client.get(f"/api/v1/products/{product.id}/images")
    assert listed.status_code == 200
    assert [image["id"] for image in listed.json()] == [image["id"] for image in images]
    assert "cloudinary_public_id" not in listed.text
    detail = client.get(f"/api/v1/products/{product.id}/images/{images[0]['id']}")
    assert detail.status_code == 200

    public_product = client.get("/api/v1/products/gold-ring")
    assert public_product.status_code == 200
    assert len(public_product.json()["images"]) == 2
    assert "thumbnail_url" in public_product.json()["images"][0]
    assert "cloudinary_public_id" not in public_product.text
    product_listing = client.get("/api/v1/products")
    assert product_listing.status_code == 200
    assert len(product_listing.json()["items"][0]["images"]) == 2


@pytest.mark.parametrize(
    ("payload", "content_type", "expected_status"),
    [
        (b"%PDF-1.7 unsupported", "application/pdf", 422),
        (_png_bytes(), "image/jpeg", 422),
        (b"broken data", "image/png", 422),
        (b"x" * (10 * 1024 * 1024 + 1), "image/png", 413),
    ],
)
def test_invalid_uploads_are_rejected_before_cloudinary(
    client, app, db_session, monkeypatch, payload, content_type, expected_status
):
    product, _ = _prepare_catalogue(db_session)
    headers = _login(client, app, db_session)
    called = []
    monkeypatch.setattr(
        "app.services.product_images.upload_image",
        lambda *_args, **_kwargs: called.append(True),
    )

    response = client.post(
        f"/api/v1/products/{product.id}/images",
        headers=headers,
        files={"files": ("ignored/../../name", payload, content_type)},
    )

    assert response.status_code == expected_status
    assert called == []


def test_upload_requires_admin_and_existing_product(client, db_session, monkeypatch):
    product, _ = _prepare_catalogue(db_session)
    called = _mock_upload(monkeypatch)

    unauthorized = _upload(client, product.id, {"Origin": ORIGIN})
    assert unauthorized.status_code == 401
    assert called == []

    app = client.app
    headers = _login(client, app, db_session)
    missing = _upload(client, product.id + 1000, headers)
    assert missing.status_code == 404
    assert called == []


def test_replace_delete_reorder_primary_and_ownership(
    client, app, db_session, monkeypatch
):
    product, _ = _prepare_catalogue(db_session)
    other = Product(
        name="Silver ring",
        slug="silver-ring",
        description="A silver ring.",
        price="99.00",
        category_id=product.category_id,
    )
    db_session.add(other)
    db_session.commit()
    db_session.refresh(other)
    headers = _login(client, app, db_session)
    _mock_upload(monkeypatch)
    deletes = []
    monkeypatch.setattr("app.services.product_images.delete_image", lambda pid: deletes.append(pid))
    created = _upload(client, product.id, headers, [_png_bytes(), _png_bytes("blue"), _png_bytes("green")])
    image_ids = [image["id"] for image in created.json()]

    wrong_owner = client.get(f"/api/v1/products/{other.id}/images/{image_ids[0]}")
    assert wrong_owner.status_code == 404
    wrong_replace = client.patch(
        f"/api/v1/products/{other.id}/images/{image_ids[0]}",
        headers=headers,
        files={"file": ("wrong-owner.png", _png_bytes(), "image/png")},
    )
    wrong_delete = client.delete(
        f"/api/v1/products/{other.id}/images/{image_ids[0]}", headers=headers
    )
    assert wrong_replace.status_code == wrong_delete.status_code == 404
    assert deletes == []
    wrong_order = client.put(
        f"/api/v1/products/{other.id}/images/reorder",
        headers=headers,
        json={"image_ids": image_ids},
    )
    assert wrong_order.status_code == 422

    reordered = client.put(
        f"/api/v1/products/{product.id}/images/reorder",
        headers=headers,
        json={"image_ids": list(reversed(image_ids))},
    )
    assert reordered.status_code == 200
    assert [image["id"] for image in reordered.json()] == list(reversed(image_ids))
    assert [image["display_order"] for image in reordered.json()] == [0, 1, 2]

    primary_id = image_ids[1]
    primary = client.put(
        f"/api/v1/products/{product.id}/images/{primary_id}/primary",
        headers=headers,
    )
    assert primary.status_code == 200
    assert primary.json()["is_primary"] is True

    replacement = client.patch(
        f"/api/v1/products/{product.id}/images/{image_ids[0]}",
        headers=headers,
        files={"file": ("new.png", _png_bytes("red"), "image/png")},
    )
    assert replacement.status_code == 200
    assert replacement.json()["old_asset_cleanup"] == "complete"
    assert len(deletes) == 1

    delete_primary = client.delete(
        f"/api/v1/products/{product.id}/images/{primary_id}", headers=headers
    )
    assert delete_primary.status_code == 200
    remaining = client.get(f"/api/v1/products/{product.id}/images").json()
    assert len(remaining) == 2
    assert sum(image["is_primary"] for image in remaining) == 1


def test_cleanup_failure_is_reported_and_retryable(client, app, db_session, monkeypatch):
    product, _ = _prepare_catalogue(db_session)
    headers = _login(client, app, db_session)
    _mock_upload(monkeypatch)

    def fail_delete(_public_id):
        raise CloudinaryOperationError("hidden SDK details")

    monkeypatch.setattr("app.services.product_images.delete_image", fail_delete)
    created = _upload(client, product.id, headers)
    image_id = created.json()[0]["id"]
    response = client.delete(
        f"/api/v1/products/{product.id}/images/{image_id}", headers=headers
    )
    assert response.status_code == 202
    assert response.json()["asset_cleanup"] == "pending"
    task = db_session.exec(select(CloudinaryCleanupTask)).one()
    assert task.attempt_count == 1
    assert task.last_error_code == "cloudinary_delete_failed"

    monkeypatch.setattr("app.services.product_images.delete_image", lambda _pid: None)
    from app.services.product_images import retry_pending_asset_cleanup

    completed, pending = retry_pending_asset_cleanup(db_session)
    assert (completed, pending) == (1, 0)
    assert db_session.exec(select(CloudinaryCleanupTask)).first() is None


def test_product_delete_queues_assets_when_cloudinary_fails(
    client, app, db_session, monkeypatch
):
    product, _ = _prepare_catalogue(db_session)
    headers = _login(client, app, db_session)
    _mock_upload(monkeypatch)
    monkeypatch.setattr(
        "app.services.product_images.delete_image",
        lambda _pid: (_ for _ in ()).throw(CloudinaryOperationError()),
    )
    created = _upload(client, product.id, headers, [_png_bytes(), _png_bytes("blue")])
    assert created.status_code == 201

    deleted = client.delete(f"/api/v1/products/{product.id}", headers=headers)

    assert deleted.status_code == 202
    assert deleted.json()["cleanup_pending"] == 2
    assert db_session.get(Product, product.id) is None
    assert len(db_session.exec(select(CloudinaryCleanupTask)).all()) == 2


def test_product_delete_returns_204_when_all_assets_are_cleaned(
    client, app, db_session, monkeypatch
):
    product, _ = _prepare_catalogue(db_session)
    headers = _login(client, app, db_session)
    _mock_upload(monkeypatch)
    deleted = []
    monkeypatch.setattr("app.services.product_images.delete_image", lambda pid: deleted.append(pid))
    assert _upload(client, product.id, headers, [_png_bytes(), _png_bytes("blue")]).status_code == 201

    response = client.delete(f"/api/v1/products/{product.id}", headers=headers)

    assert response.status_code == 204
    assert response.content == b""
    assert db_session.get(Product, product.id) is None
    assert len(deleted) == 2
    assert db_session.exec(select(CloudinaryCleanupTask)).first() is None


def test_cloudinary_upload_failure_is_generic_and_compensated(
    client, app, db_session, monkeypatch
):
    product, _ = _prepare_catalogue(db_session)
    headers = _login(client, app, db_session)
    deleted = []
    monkeypatch.setattr(
        "app.services.product_images.upload_image",
        lambda *_args, **_kwargs: (_ for _ in ()).throw(CloudinaryOperationError("secret")),
    )
    monkeypatch.setattr("app.services.product_images.delete_image", lambda pid: deleted.append(pid))

    response = _upload(client, product.id, headers)

    assert response.status_code == 502
    assert "secret" not in response.text
    assert len(deleted) == 1
    assert db_session.exec(select(ProductImage)).first() is None


def test_database_failure_after_upload_compensates_cloudinary(
    client, app, db_session, monkeypatch
):
    product, _ = _prepare_catalogue(db_session)
    headers = _login(client, app, db_session)
    _mock_upload(monkeypatch)
    deleted = []
    monkeypatch.setattr("app.services.product_images.delete_image", lambda pid: deleted.append(pid))
    monkeypatch.setattr(
        db_session,
        "commit",
        lambda: (_ for _ in ()).throw(SQLAlchemyError("database details")),
    )

    response = _upload(client, product.id, headers)

    assert response.status_code == 503
    assert "database details" not in response.text
    assert len(deleted) == 1
    assert db_session.exec(select(ProductImage)).first() is None
