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

1. **HTTP layer (`src/server.ts`)**: `createApp` runs database migrations, wires `OrderRepository`, parses JSON bodies, validates inputs, and routes requests. Unhandled errors and malformed JSON (`400`) are handled by the Express error middleware (`500` returns `{ error: "Internal server error" }`).
2. **Persistence layer (`src/repositories/orderRepository.ts`)**: `OrderRepository` executes order creation (`createOrder`) inside a SQLite transaction, counts matching orders (`countOrders`), and queries paginated orders with their line items (`getOrders`).
3. **Database layer (`src/db/`)**: `connection.ts` opens the SQLite database via `better-sqlite3` with `foreign_keys = ON`. `migrate.ts` tracks applied versions in `schema_migrations` and runs pending migrations transactionally.

## API

See [docs/openapi.yaml](docs/openapi.yaml) for the full OpenAPI 3 specification.

- `POST /orders` — Validates `customerId`, `totalAmount` (>= 0), and non-empty `items` (each with `productId`, integer `quantity` >= 1, `unitPrice` >= 0). Returns `201` with the created order (initial status `Pending`), or `400` on validation/JSON errors.
- `GET /orders` — Lists orders newest first. Supports query parameters:
  - `page` (integer >= 1, default `1`)
  - `pageSize` (integer 1–100, default `10`)
  - `status` (optional non-empty string filter)
  Returns `200` with `{ result, total }`, or `400` on invalid query parameters.
- `GET /health` — Returns `200` with `{ status: "ok" }`.
- Errors — Returns `400` (`{ error, errors? }`) for validation failures or `{ error: "Malformed JSON body" }` for invalid JSON, and `500` (`{ error: "Internal server error" }`) for unexpected errors.

## Data model

- `orders` — `id` (TEXT PK), `customer_id` (TEXT), `total_amount` (REAL >= 0), `status` (TEXT, default `'Pending'`), `created_at` (TEXT ISO timestamp). Indexed on `customer_id` and `status`.
- `order_items` — `id` (TEXT PK), `order_id` (TEXT FK -> `orders.id` ON DELETE CASCADE), `product_id` (TEXT), `quantity` (INTEGER > 0), `unit_price` (REAL >= 0). Indexed on `order_id`.
- `schema_migrations` — `version` (INTEGER PK), `name` (TEXT), `applied_at` (TEXT) used by `migrate()` to apply each migration once.

## Configuration

- `PORT` — HTTP port to listen on (default: `3000`).
- `DB_PATH` — Path to the SQLite database file (default: `orders.db`).

Available npm scripts:

- `npm run dev` — Run the TypeScript server directly with `tsx`.
- `npm run build` — Compile TypeScript to `dist/` with `tsc`.
- `npm start` — Run the compiled server (`node dist/server.js`).
- `npm test` — Run the Vitest test suite (`vitest run`).

## Project layout

- `src/server.ts` – Express app and route handlers.
- `src/db/` – SQLite connection and migrations.
- `src/repositories/orderRepository.ts` – transactional order persistence.
- `src/models/order.ts` – order types.
- `docs/openapi.yaml` – OpenAPI 3 specification for the HTTP API.
- `tests/orders.spec.ts` – Vitest + supertest integration tests.
