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

For production builds:

```bash
npm run build
npm start
```

Environment variables:

- `PORT` – HTTP port to listen on (default `3000`).
- `DB_PATH` – SQLite database file path (default `orders.db`).

The server listens on `http://localhost:3000` by default.

## Test

```bash
npm test
```

Or run Vitest directly:

```bash
npx vitest run
```

## How it works

### Request flow

1. `src/server.ts` creates the Express app (`createApp`), runs database migrations, and wires up `POST /orders`, `GET /orders`, and `GET /health`.
2. Incoming JSON bodies and query parameters are validated in `src/server.ts` before calling `OrderRepository` in `src/repositories/orderRepository.ts`.
3. `OrderRepository` uses the `better-sqlite3` connection from `src/db/connection.ts` (with `foreign_keys = ON`) to read and write orders transactionally.

### Endpoints

- `POST /orders` – Validates `customerId`, `totalAmount`, and `items` (`productId`, integer `quantity >= 1`, `unitPrice >= 0`). Inserts the order and its items in a transaction and returns `201` with the created order.
- `GET /orders` – Lists orders with optional query parameters:
  - `page` (integer >= 1, default `1`)
  - `pageSize` (integer 1–100, default `10`)
  - `status` (non-empty string filter)
  Returns `200` with `{ result, total }`.
- `GET /health` – Returns `200` with `{ status: 'ok' }`.

Validation failures return `400` with `{ error, errors }`. Malformed JSON returns `400` with `{ error: 'Malformed JSON body' }`, and unexpected errors return `500` with `{ error: 'Internal server error' }`. See `docs/openapi.yaml` for the full API specification.

### Data model and migrations

`migrate()` in `src/db/migrate.ts` runs on startup and tracks applied versions in `schema_migrations`:

- `orders` – `id`, `customer_id`, `total_amount`, `status` (defaults to `'Pending'`), `created_at`.
- `order_items` – `id`, `order_id` (foreign key to `orders.id` with `ON DELETE CASCADE`), `product_id`, `quantity`, `unit_price`.

## Project layout

- `src/server.ts` – Express app and route handlers.
- `src/db/` – SQLite connection and migrations.
- `src/repositories/orderRepository.ts` – transactional order persistence.
- `src/models/order.ts` – order types.
- `docs/openapi.yaml` – OpenAPI 3 specification for the HTTP API.
- `tests/orders.spec.ts` – Vitest + supertest integration tests.
