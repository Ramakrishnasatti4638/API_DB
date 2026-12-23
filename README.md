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

## Architecture

- `src/server.ts` – `createApp` runs migrations on startup, wires `express.json()`, validates request bodies/query parameters, routes `POST /orders`, `GET /orders`, and `GET /health`, and handles malformed JSON (400) and unexpected errors (500).
- `src/repositories/orderRepository.ts` – `OrderRepository` persists orders and their items atomically inside SQLite transactions and queries paginated orders with their items.
- `src/db/connection.ts` & `src/db/migrate.ts` – `createConnection` opens the SQLite database with `foreign_keys = ON`, and `migrate` applies versioned SQL migrations tracked in `schema_migrations`.

## API

See [docs/openapi.yaml](docs/openapi.yaml) for the full OpenAPI 3 specification.

- `POST /orders` – Validates `customerId`, `totalAmount` (>= 0), and non-empty `items` (`productId`, integer `quantity >= 1`, `unitPrice >= 0`), creates the order with status `Pending`, and returns `201` with the created order.
- `GET /orders` – Returns `200` with `{ result, total }`. Supports query parameters:
  - `page` – integer `>= 1` (default `1`)
  - `pageSize` – integer `1..100` (default `10`, max `100`)
  - `status` – optional non-empty status filter
- `GET /health` – Returns `200` with `{ status: "ok" }`.
- Errors: `400` for validation errors (`{ error, errors }`) or malformed JSON (`{ error: "Malformed JSON body" }`); `500` for internal errors (`{ error: "Internal server error" }`).

## Data model

- `orders` – `id` (PK), `customer_id`, `total_amount` (`>= 0`), `status` (default `'Pending'`), `created_at`. Indexed on `customer_id` and `status`.
- `order_items` – `id` (PK), `order_id` (FK -> `orders.id` with `ON DELETE CASCADE`), `product_id`, `quantity` (`> 0`), `unit_price` (`>= 0`). Indexed on `order_id`.
- `schema_migrations` – tracks applied migration `version`, `name`, and `applied_at`.

## Configuration

- `PORT` – HTTP listen port (default `3000`).
- `DB_PATH` – SQLite database file path (default `orders.db`).
- Scripts in `package.json`: `npm run dev` (`tsx src/server.ts`), `npm run build` (`tsc`), `npm start` (`node dist/server.js`), `npm test` (`vitest run`).

## Project layout

- `src/server.ts` – Express app and route handlers.
- `src/db/` – SQLite connection and migrations.
- `src/repositories/orderRepository.ts` – transactional order persistence.
- `src/models/order.ts` – order types.
- `docs/openapi.yaml` – OpenAPI 3 specification for the HTTP API.
- `tests/orders.spec.ts` – Vitest + supertest integration tests.
