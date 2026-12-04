# React + Vite

## Backend API

Copy `.env.example` to `.env` and set `VITE_API_BASE_URL` to the public FastAPI
base URL, including its version prefix (for example,
`http://localhost:8000/api/v1`). Restart Vite after changing environment
variables. Values prefixed with `VITE_` are included in browser code, so use
them only for public configuration such as the API address, never credentials
or private keys.

The storefront reads products from `GET /products` and `GET /products/{slug}`
and categories from `GET /categories`. Product listing supports server-side
search, category/availability/featured filters, sorting, and offset pagination.
The current backend search matches product names only; category responses do
not include product counts. Public product image records include both a detail
URL and a smaller thumbnail URL. In production, add the deployed storefront
origin to the backend's `ALLOWED_ORIGINS` setting.

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
