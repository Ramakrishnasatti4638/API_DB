# Orders API

A small Express + TypeScript HTTP API exposing `POST /orders`, `GET /orders`, and `GET /health` endpoints persisted in SQLite (`better-sqlite3`; file set by `DB_PATH`, default `orders.db`), with OpenAPI documentation in `docs/openapi.yaml` and a Vitest test suite in `tests/orders.spec.ts`.

## Requirements

- Node.js >= 18

## Setup

```bash
npm install
```

## Configuration

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3000` | Port the HTTP server listens on |
| `DB_PATH` | `orders.db` | Path to the SQLite database file |

## Run

- Development (runs TypeScript directly with `tsx`):
  ```bash
  npm run dev
  ```
- Production build and start:
  ```bash
  npm run build
  npm start
  ```

The server listens on `http://localhost:3000` by default.

## Test

```bash
npm test
```

(`npm test` runs `vitest run`.)

## Architecture

1. **HTTP layer (`src/server.ts`)**: `createApp` runs database migrations, wires `express.json()`, validates requests, and handles errors (`400` for validation errors or malformed JSON, `500` for unexpected errors).
2. **Persistence (`src/repositories/orderRepository.ts`)**: `OrderRepository` creates orders and their items inside a SQLite transaction, counts orders, and queries paginated orders with their items.
3. **Database & migrations (`src/db/connection.ts`, `src/db/migrate.ts`)**: `createConnection` opens SQLite with `foreign_keys = ON`, and `migrate` applies pending versioned SQL migrations tracked in `schema_migrations`.

## API Reference

### `GET /health`

Returns `200 OK` with:

```json
{ "status": "ok" }
```

### `POST /orders`

Creates an order with status `Pending`.

**Request body:**

- `customerId` (string, required, non-empty)
- `totalAmount` (number, required, `>= 0`)
- `items` (array, required, at least 1 item):
  - `productId` (string, required, non-empty)
  - `quantity` (integer, required, `>= 1`)
  - `unitPrice` (number, required, `>= 0`)

**Example:**

```bash
curl -X POST http://localhost:3000/orders \
  -H "Content-Type: application/json" \
  -d '{
    "customerId": "cust-1",
    "totalAmount": 25.5,
    "items": [{ "productId": "prod-1", "quantity": 2, "unitPrice": 12.75 }]
  }'
```

**Responses:**

- `201 Created`: returns the created order (`id`, `customerId`, `totalAmount`, `status: "Pending"`, `createdAt`, `items[]` with generated `id`s).
- `400 Bad Request`: returns `{ "error": "...", "errors": ["..."] }` for validation failures, or `{ "error": "Malformed JSON body" }` for invalid JSON.
- `500 Internal Server Error`: returns `{ "error": "Internal server error" }`.

### `GET /orders`

Returns paginated orders ordered by `created_at DESC, id`.

**Query parameters:**

- `page` (integer `>= 1`, default `1`)
- `pageSize` (integer `>= 1` and `<= 100`, default `10`)
- `status` (non-empty string, optional)

**Example:**

```bash
curl "http://localhost:3000/orders?page=1&pageSize=10&status=Pending"
```

**Responses:**

- `200 OK`: returns `{ "result": Order[], "total": number }`.
  - Note: `OrderRepository.getOrders` currently calculates `OFFSET page * pageSize` (instead of `(page - 1) * pageSize`), so `page=1` skips the first `pageSize` orders.
- `400 Bad Request`: returns `{ "error": "...", "errors": ["..."] }` if `page`, `pageSize`, or `status` is invalid.

## Data Model & Migrations

`migrate(db)` creates `schema_migrations` if missing and applies unapplied migrations in transactions:

- `orders`: `id` (TEXT PK), `customer_id` (TEXT), `total_amount` (REAL `>= 0`), `status` (TEXT, default `'Pending'`), `created_at` (TEXT).
- `order_items`: `id` (TEXT PK), `order_id` (TEXT FK → `orders.id` `ON DELETE CASCADE`), `product_id` (TEXT), `quantity` (INTEGER `> 0`), `unit_price` (REAL `>= 0`).
- `schema_migrations`: `version` (INTEGER PK), `name` (TEXT), `applied_at` (TEXT).

## Project layout

- `src/server.ts` – Express app and route handlers.
- `src/db/` – SQLite connection and migrations.
- `src/repositories/orderRepository.ts` – transactional order persistence.
- `src/models/order.ts` – order types.
- `docs/openapi.yaml` – OpenAPI 3 specification for the HTTP API.
- `tests/orders.spec.ts` – Vitest + supertest integration tests.
