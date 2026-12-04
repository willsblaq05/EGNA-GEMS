# EGNA GEMS

An accessories and jewellery storefront foundation with WhatsApp ordering and an authenticated administrator API.

## Tech Stack

**Frontend:** React, Vite, JavaScript, Tailwind CSS
**Backend:** Python, FastAPI, SQLModel, PostgreSQL, Alembic

**Initial free hosting plan:**
- Cloudflare Pages — static frontend and same-origin API proxy
- Render — FastAPI API
- Neon — managed PostgreSQL
- Cloudinary — product images

## Project Structure

```
EGNA GEMS/
├── frontend/    # React + Vite + Tailwind
├── backend/     # FastAPI + SQLModel
├── .gitignore
└── README.md
```

## Development

```powershell
# Frontend
cd frontend
npm.cmd install
npm.cmd run dev

# Backend
cd backend
.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload
```

API documentation is served at `http://127.0.0.1:8000/docs` while the backend is running.

### Backend migrations and tests

Run these from `backend/` after activating the virtual environment:

```powershell
alembic upgrade head       # Apply schema migrations
python -m pytest           # Run isolated backend tests
alembic current            # Show the database revision
alembic check              # Detect model/schema drift
```

The backend is split by responsibility: `api/routes` handles HTTP input and responses; `core` owns settings and error translation; `db` builds the engine and request-scoped sessions; `models` defines tables and registers them for Alembic. A request enters a route, receives settings or a session through the FastAPI app/dependency system, and returns a validated response. Business operations can be added in `services` as needed.

The backend test suite requires a dedicated PostgreSQL database whose name ends in `_test` (set `TEST_DATABASE_URL`, or configure a development URL ending in `_dev` so the fixture can derive it). Each database test creates and drops its own temporary schema. Cloudinary calls are mocked; tests never use real assets or account credentials.

Catalogue reads are public under `/api/v1`. Category and product mutations require an active administrator session, an exact allowed `Origin`, and a valid `X-CSRF-Token` header. Production must provide a shared `CSRF_SECRET`; do not expose mutation routes without administrator authentication.

### Provision an administrator

Run this from `backend/` after applying the database migrations. The password is requested interactively and is never passed as a command-line argument:

```powershell
python -m app.cli create-admin --email admin@example.com
```

Administrator login attempts are limited per normalized email and client IP. The counters are stored in PostgreSQL, shared across app workers, and expire after the configured window. When running behind a reverse proxy, configure Uvicorn to trust forwarded client addresses only from that proxy; otherwise requests are grouped under the proxy's address.

### Cloudinary configuration

Install backend dependencies, then set `CLOUDINARY_URL` in `backend/.env` for local development or in the deployment secret store. Copy the value from Cloudinary Console → Settings → API Keys; its format is `cloudinary://API_KEY:API_SECRET@CLOUD_NAME`. The backend validates the URL and initializes Cloudinary's official Python SDK without logging the credentials. Production settings require a valid value. Keep the API secret on the server; the frontend will only receive secure delivery URLs.

The image validator accepts JPEG, PNG, and WebP based on decoded file content, checks any declared MIME type against that content, and rejects animated or malformed files. Defaults limit each image to 10 MiB, 8,000 pixels on either side, and 40 million pixels total. These values can be adjusted with `PRODUCT_IMAGE_MAX_UPLOAD_BYTES`, `PRODUCT_IMAGE_MAX_DIMENSION`, and `PRODUCT_IMAGE_MAX_PIXELS`.

Optimization happens on delivery through Cloudinary; the stored upload remains unchanged, avoiding a Pillow re-encode followed by another lossy transformation. Fixed thumbnail (600 px) and detail (2,000 px) presets use `q_auto`/`f_auto` and `c_limit`, which keeps the full image, preserves its aspect ratio, and does not upscale. Cropping (`c_fill`) deliberately removes edges to fill a fixed ratio; use it only where the design calls for that. Product image containers should use CSS layout rules for visual consistency without forcing every original image into one ratio.

The admin upload endpoint accepts repeated `files` parts in a `multipart/form-data` request, up to five files per batch by default, each subject to the configured byte and dimension limits. Configure an ingress or reverse-proxy request-body cap as well; the application checks each spooled file before it reads its contents but multipart parsers may spool incoming bodies first. Upload metadata is committed as one database transaction after Cloudinary succeeds. Failed uploads or database commits trigger best-effort Cloudinary deletion; failures are recorded in `cloudinary_cleanup_task` when the database is available.

Image replacement, image deletion, and product deletion record old Cloudinary assets in the same transaction as their metadata change. If synchronous deletion fails, the API returns `202 Accepted` with cleanup marked pending. Retry these operations from `backend/` with `python -m app.cli retry-cloudinary-cleanup`; schedule that command operationally if automatic retries are needed. Product deletion remains synchronous for a small gallery; the database rows are removed first in the committed transaction, and Cloudinary cleanup is retried from the durable task table if needed.

Public `GET /api/v1/products` and `GET /api/v1/products/{slug}` responses include an ordered `images` array. Each image exposes `id`, `secure_url` (detail preset), `thumbnail_url`, `content_type`, `width`, `height`, `display_order`, and `is_primary`. Delivery URLs are generated from Cloudinary public IDs; those IDs and the API secret are not returned publicly. `GET /api/v1/products/{product_id}/images` and `GET /api/v1/products/{product_id}/images/{image_id}` provide the same public gallery fields.

Admin image operations are `POST /api/v1/products/{product_id}/images` with repeated multipart `files`, `PATCH /api/v1/products/{product_id}/images/{image_id}` with one multipart `file`, `DELETE` on that image path, `PUT /api/v1/products/{product_id}/images/reorder` with `{"image_ids": [3, 1, 2]}`, and `PUT /api/v1/products/{product_id}/images/{image_id}/primary`. Every mutation requires an active admin session, allowed Origin, and CSRF token. Oversized images return `413`, invalid image content returns `422`, storage failures return `502`, and database metadata failures return `503`. Cleanup-pending replacement or deletion returns `202` with a status field.

Example upload from PowerShell (replace the session cookie and CSRF token with values from the authenticated admin session):

```powershell
curl.exe -X POST "http://127.0.0.1:8000/api/v1/products/42/images" `
  -H "Origin: http://localhost:5173" `
  -H "Cookie: egna_admin_session=<session-token>" `
  -H "X-CSRF-Token: <csrf-token>" `
  -F "files=@C:\images\ring-front.jpg;type=image/jpeg" `
  -F "files=@C:\images\ring-side.webp;type=image/webp"
```

## Phase Status

- [x] Phase 1 — Project foundation
- [ ] Phase 2 — Frontend foundation
- [x] Phase 3 — Database
- [ ] Phase 4 — Image storage
- [x] Phase 5 — Authentication
- [x] Phase 6 — Product image management
