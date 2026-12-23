# Orders API

A small Express + TypeScript HTTP API exposing `POST /orders`, `GET /orders` and `GET /health` endpoints persisted in SQLite (`better-sqlite3`; file set by `DB_PATH`, default `orders.db`), with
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
npm run dev     # start with tsx (src/server.ts)
npm run build   # compile TypeScript to dist/
npm start       # run the compiled server (dist/server.js)
```

The server listens on `http://localhost:3000` by default.

## Test

```bash
npm test
```

## How it works

```
Client -> src/server.ts (routes + validation) -> OrderRepository -> SQLite (better-sqlite3)
                          |                                              ^
                          +-- createApp() runs migrate() ----------------+
```

- **`src/server.ts`** – `createApp(db?, repo?)` builds the Express app. It runs the migrations, parses JSON bodies, validates input by hand and delegates persistence to `OrderRepository`. A final error handler turns failures into JSON responses.
- **`src/repositories/orderRepository.ts`** – `createOrder` inserts an order and its items in one transaction (new orders get status `Pending` and UUID ids); `getOrders` and `countOrders` read with an optional status filter, newest first.
- **`src/db/connection.ts`** – opens the SQLite file and enables foreign keys.
- **`src/db/migrate.ts`** – applies pending migrations in order, recording them in `schema_migrations`.
- **`src/models/order.ts`** – the order types.

### Data model

- `orders` (`id`, `customer_id`, `total_amount`, `status` default `Pending`, `created_at`), indexed on `customer_id` and `status`.
- `order_items` (`id`, `order_id`, `product_id`, `quantity`, `unit_price`), indexed on `order_id`; deleted with their order (`ON DELETE CASCADE`).
- `schema_migrations` – applied migration versions.

## API

The full contract is in `docs/openapi.yaml`.

### `POST /orders`

Body: `customerId` (non-empty string), `totalAmount` (number >= 0) and `items` (non-empty array of `{ productId, quantity, unitPrice }`). `productId` must be a non-empty string, `quantity` a whole number >= 1 and `unitPrice` a number >= 0. Returns `201` with the created order (including its items).

### `GET /orders`

Query parameters:

- `page` – integer >= 1 (default 1).
- `pageSize` – integer >= 1 and <= 100 (default 10).
- `status` – non-empty string; only orders with that status are returned.

Returns `200` with `{ "result": [orders], "total": <number of orders matching the status filter> }`.

Note: the repository computes the SQL offset as `page * pageSize`, so check the behaviour of the first page against your expectations before relying on it.

### `GET /health`

Returns `200` with `{ "status": "ok" }`.

### Errors

- `400` for validation failures: `{ "error": "<messages joined by '; '>", "errors": ["<message>", ...] }`.
- `400` for malformed JSON: `{ "error": "Malformed JSON body" }`.
- `500`: `{ "error": "Internal server error" }`.

## Configuration

- `PORT` – listening port (default `3000`).
- `DB_PATH` – SQLite file (default `orders.db`).
- `NODE_ENV=test` – importing `src/server.ts` does not start listening, so tests can use `createApp` with their own database.

## Project layout

- `src/server.ts` – Express app, validation and route handlers.
- `src/db/connection.ts` – SQLite connection.
- `src/db/migrate.ts` – schema migrations.
- `src/repositories/orderRepository.ts` – transactional order persistence.
- `src/models/order.ts` – order types.
- `docs/openapi.yaml` – OpenAPI 3 specification for the HTTP API.
- `tests/orders.spec.ts` – Vitest + supertest integration tests.
