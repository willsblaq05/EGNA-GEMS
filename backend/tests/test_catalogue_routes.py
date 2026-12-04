from app.core.security import hash_password
from app.db.session import get_session
from app.models import AdminUser

ORIGIN = "http://localhost:5173"
PASSWORD = "a sufficiently long admin passphrase"


def _session_override(session):
    def override():
        yield session

    return override


def test_catalogue_writes_require_an_administrator(client):
    requests = (
        client.post(
            "/api/v1/categories",
            headers={"Origin": ORIGIN},
            json={"name": "Rings", "slug": "rings"},
        ),
        client.patch(
            "/api/v1/categories/1",
            headers={"Origin": ORIGIN},
            json={"name": "Updated"},
        ),
        client.delete("/api/v1/categories/1", headers={"Origin": ORIGIN}),
        client.post(
            "/api/v1/products",
            headers={"Origin": ORIGIN},
            json={
                "name": "Ring",
                "slug": "ring",
                "description": "Gold ring",
                "price": "10.00",
                "category_id": 1,
            },
        ),
        client.patch(
            "/api/v1/products/1",
            headers={"Origin": ORIGIN},
            json={"name": "Updated"},
        ),
        client.delete("/api/v1/products/1", headers={"Origin": ORIGIN}),
    )

    assert all(response.status_code == 401 for response in requests)
    assert all(
        response.json()["error"]["code"] == "not_authenticated"
        for response in requests
    )


def test_category_and_product_http_crud(client, app, db_session):
    admin = AdminUser(email="owner@example.com", password_hash=hash_password(PASSWORD))
    db_session.add(admin)
    db_session.commit()
    db_session.refresh(admin)
    app.dependency_overrides[get_session] = _session_override(db_session)
    try:
        login = client.post(
            "/api/v1/auth/login",
            headers={"Origin": ORIGIN},
            json={"email": admin.email, "password": PASSWORD},
        )
        assert login.status_code == 200
        write_headers = {
            "Origin": ORIGIN,
            "X-CSRF-Token": login.json()["csrf_token"],
        }

        category_response = client.post(
            "/api/v1/categories",
            headers=write_headers,
            json={"name": "Rings", "slug": "rings", "image_url": "/images/rings.svg"},
        )
        assert category_response.status_code == 201
        category = category_response.json()
        assert category["name"] == "Rings"
        assert category["image_url"] == "/images/rings.svg"

        category_update = client.patch(
            f"/api/v1/categories/{category['id']}",
            headers=write_headers,
            json={"name": "Fine Rings"},
        )
        assert category_update.status_code == 200
        assert category_update.json()["name"] == "Fine Rings"

        duplicate_category = client.post(
            "/api/v1/categories",
            headers=write_headers,
            json={"name": "Bands", "slug": "rings"},
        )
        assert duplicate_category.status_code == 409
        assert duplicate_category.json()["error"]["code"] == "duplicate_slug"
        invalid_product = client.post(
            "/api/v1/products", headers=write_headers, json={"id": 123}
        )
        assert invalid_product.status_code == 422

        assert client.get("/api/v1/categories").json()[0]["slug"] == "rings"
        assert client.get("/api/v1/categories/rings").status_code == 200
        assert client.get("/api/v1/categories/missing").status_code == 404

        product_response = client.post(
            "/api/v1/products",
            headers=write_headers,
            json={
                "name": "Gold Ring",
                "slug": "gold-ring",
                "description": "A polished gold ring.",
                "price": "125.40",
                "category_id": category["id"],
                "is_available": True,
                "is_featured": False,
            },
        )
        assert product_response.status_code == 201
        product = product_response.json()
        assert product["price"] == "125.40"
        assert product["category"]["slug"] == "rings"
        assert product["category"]["name"] == "Fine Rings"

        listing = client.get(
            "/api/v1/products",
            params={"category": "rings", "search": "gold", "limit": 10},
        )
        assert listing.status_code == 200
        assert listing.json()["total"] == 1
        assert listing.json()["items"][0]["slug"] == "gold-ring"

        updated = client.patch(
            f"/api/v1/products/{product['id']}",
            headers=write_headers,
            json={"is_featured": True},
        )
        assert updated.status_code == 200
        assert updated.json()["is_featured"] is True

        assert client.delete(
            f"/api/v1/categories/{category['id']}", headers=write_headers
        ).status_code == 409
        assert client.delete(
            f"/api/v1/products/{product['id']}", headers=write_headers
        ).status_code == 204
        assert client.delete(
            f"/api/v1/categories/{category['id']}", headers=write_headers
        ).status_code == 204
        assert client.get("/api/v1/products/gold-ring").status_code == 404
    finally:
        app.dependency_overrides.clear()


def test_catalogue_mutations_require_csrf_and_allowed_origin(client, app, db_session):
    admin = AdminUser(email="owner@example.com", password_hash=hash_password(PASSWORD))
    db_session.add(admin)
    db_session.commit()
    app.dependency_overrides[get_session] = _session_override(db_session)
    try:
        login = client.post(
            "/api/v1/auth/login",
            headers={"Origin": ORIGIN},
            json={"email": admin.email, "password": PASSWORD},
        )
        csrf = login.json()["csrf_token"]
        without_csrf = client.post(
            "/api/v1/categories",
            headers={"Origin": ORIGIN},
            json={"name": "Rings", "slug": "rings"},
        )
        assert without_csrf.status_code == 403
        assert without_csrf.json()["error"]["code"] == "csrf_validation_failed"

        wrong_origin = client.post(
            "/api/v1/categories",
            headers={"Origin": "https://attacker.example", "X-CSRF-Token": csrf},
            json={"name": "Rings", "slug": "rings"},
        )
        assert wrong_origin.status_code == 403
        assert wrong_origin.json()["error"]["code"] == "origin_not_allowed"
    finally:
        app.dependency_overrides.clear()


def test_deactivated_admin_cannot_mutate_catalogue(client, app, db_session):
    admin = AdminUser(email="owner@example.com", password_hash=hash_password(PASSWORD))
    db_session.add(admin)
    db_session.commit()
    db_session.refresh(admin)
    app.dependency_overrides[get_session] = _session_override(db_session)
    try:
        login = client.post(
            "/api/v1/auth/login",
            headers={"Origin": ORIGIN},
            json={"email": admin.email, "password": PASSWORD},
        )
        assert login.status_code == 200

        admin.is_active = False
        db_session.add(admin)
        db_session.commit()

        response = client.post(
            "/api/v1/categories",
            headers={
                "Origin": ORIGIN,
                "X-CSRF-Token": login.json()["csrf_token"],
            },
            json={"name": "Rings", "slug": "rings"},
        )
        assert response.status_code == 401
        assert response.json()["error"]["code"] == "not_authenticated"

        admin.is_active = True
        db_session.add(admin)
        db_session.commit()
        restored_account = client.post(
            "/api/v1/categories",
            headers={
                "Origin": ORIGIN,
                "X-CSRF-Token": login.json()["csrf_token"],
            },
            json={"name": "Rings", "slug": "rings"},
        )
        assert restored_account.status_code == 401
    finally:
        app.dependency_overrides.clear()


def test_openapi_documents_authentication_boundary(client):
    schema = client.get("/openapi.json").json()
    operation = schema["paths"]["/api/v1/products"]["post"]

    assert "active administrator session" in operation["description"]
    assert "X-CSRF-Token" in operation["description"]
    price_schema = schema["components"]["schemas"]["ProductRead"]["properties"]["price"]
    assert price_schema["type"] == "string"
