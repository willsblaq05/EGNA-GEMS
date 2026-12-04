# Free hosting setup

This repository is prepared for a no-cost initial deployment:

- Vercel hosts the static Vite storefront, serves React Router deep links, and
  proxies `/api/*` to the backend through `frontend/vercel.json`.
- Render hosts the FastAPI API.
- Neon provides PostgreSQL on its free tier.
- Cloudinary stores product images on its free tier.

The proxy keeps browser requests and administrator session cookies on the
storefront origin.

This is suitable for a preview or early trial. Render's free API sleeps after
15 minutes without traffic, so the first request after idle can take about a
minute. Neon Free has monthly compute and storage limits. Keep a separate,
current backup of catalogue data and images; free-tier limits and policies can
change.

## Before deploying

1. Rotate the Cloudinary API secret in its console before publishing. A real
   credential had been placed in the tracked environment template. The
   template now contains placeholders; use the newly rotated URL only in
   Render's secret settings and your local ignored `.env` file.
2. Push the repository to the Git provider connected to Render and Vercel. Do
   not commit either `.env` file or any real credentials.
3. Create a Neon project and database. Copy its pooled connection string for
   the API. Change the URL scheme from `postgresql://` to
   `postgresql+psycopg://` so the configured Psycopg 3 driver is selected.
4. In Render, create a Blueprint from this repository and apply `render.yaml`.
   This creates the free FastAPI service. Set its `DATABASE_URL`,
   `CLOUDINARY_URL`, and a randomly generated `CSRF_SECRET` in the Render
   dashboard. Do not add a payment method if you want to prevent accidental
   charges; Render may suspend free services after a quota is exhausted.
5. In Vercel, create a project connected to the same repository. Set the root
   directory to `frontend`, build command to `npm run build`, and output
   directory to `dist`. Keep `frontend/vercel.json` in that project root; it
   sends `/api/*` to the Render service and falls back to `index.html` for
   client-side routes such as `/admin/login`.
6. Set the Vercel environment variable `VITE_API_BASE_URL` to `/api/v1` for
   Production (and Preview if you use preview deployments), then redeploy so
   Vite embeds it in the frontend build. The Vercel API rewrite currently
   targets `https://egna-gems-api.onrender.com`; update that destination in
   `frontend/vercel.json` if your Render service has a different hostname.
7. After the Vercel site is deployed, set the Render API's `ALLOWED_ORIGINS`
   to the exact storefront origin, such as `https://your-project.vercel.app`,
   with no path or trailing slash. Add your custom domain too if you use one,
   separated by a comma, then redeploy the API.

Vite embeds `VITE_API_BASE_URL` during the frontend build. Never put secrets in
`VITE_` variables.

## Apply the database schema and create the first administrator

Run these commands from `backend/` in a local terminal after setting
`ENVIRONMENT=production`, `DATABASE_URL`, `ALLOWED_ORIGINS`, `CSRF_SECRET`, and
`CLOUDINARY_URL` in that terminal's environment. Use the same Neon database URL
as Render. Do not put production credentials into a committed file.

```powershell
.\.venv\Scripts\Activate.ps1
alembic upgrade head
python -m app.cli create-admin --email you@example.com
```

The administrator command prompts for the password without echoing it. Save
the password in a password manager. Render's free web service does not provide
the one-off job/shell workflow needed to run these commands there, so applying
migrations and creating the first administrator locally against Neon is
intentional.

## Verify after deployment

- Open `https://<api-host>/api/v1/health`; expect a small `status: ok` response.
- Open `https://<api-host>/api/v1/ready`; expect `status: ready` and
  `database: ok` after migrations have run.
- Open the storefront, browse products, and check browser developer tools for
  failed API requests.
- Sign in to the admin and verify the session remains active while navigating.
- Upload an image and confirm it appears in Cloudinary and in the storefront.

Free services can sleep, restart, reach quotas, or change their free-tier
terms. Do not rely on them as the only copy of business data.
