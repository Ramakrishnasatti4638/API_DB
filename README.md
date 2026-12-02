# Orders API

A small Express + TypeScript HTTP API exposing `POST /orders` and `GET /orders` endpoints persisted in SQLite (`better-sqlite3`; file set by `DB_PATH`, default `orders.db`), with
OpenAPI documentation in `docs/openapi.yaml` and a Vitest test suite in
`tests/orders.spec.ts`.

## Requirements

- Node.js >= 18

## Setup

```bash
npm install
```

## Run

```bash
npm run dev
```

The server listens on `http://localhost:3000` by default.

## Test

```bash
npx vitest run
```

## Project layout

- `src/server.ts` – Express app and route handlers.
- `src/db/` – SQLite connection and migrations.
- `src/repositories/orderRepository.ts` – transactional order persistence.
- `src/models/order.ts` – order types.
- `docs/openapi.yaml` – OpenAPI 3 specification for the HTTP API.
- `tests/orders.spec.ts` – Vitest + supertest integration tests.

## Web app (orders dashboard)

`web/` is a Vite + React + TypeScript app with an orders dashboard: a Syncfusion Data Grid (filtering, paging, Excel export), a revenue-by-month column chart, and a week-view Scheduler of deliveries. It uses the Syncfusion Material 3 theme and reads from `GET /orders` (proxied to `localhost:3000` in dev).

Because the API has no delivery date, deliveries are planned 3 days after `createdAt`. Without a Syncfusion license key, the components show a trial banner.

```bash
cd web && npm install
npm run dev     # start the API first (npm run dev in the repo root)
npm test
npm run build
```
