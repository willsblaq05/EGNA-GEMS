def test_root_returns_discovery_links(client):
    response = client.get("/")

    assert response.status_code == 200
    assert response.json() == {
        "message": "Welcome to MiniStore Test API",
        "docs": "/docs",
        "health": "/api/v1/health",
    }
