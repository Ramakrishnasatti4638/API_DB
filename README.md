# Orders API

A small Express + TypeScript HTTP API exposing `POST /orders`, `GET /orders`, and `GET /health` endpoints, persisted in SQLite (`better-sqlite3`; file set by `DB_PATH`, default `orders.db`), with OpenAPI documentation in `docs/openapi.yaml` and a Vitest test suite in `tests/orders.spec.ts`.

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

```bash
npm run dev
```

The server listens on `http://localhost:3000` by default (or `PORT` if set).

Available scripts in `package.json`:

- `npm run dev` – run `src/server.ts` directly with `tsx`.
- `npm run build` – compile TypeScript to `dist/` with `tsc`.
- `npm start` – run the compiled server (`node dist/server.js`).
- `npm test` – run the Vitest test suite (`vitest run`).

## Test

```bash
npm test
```

## Architecture

1. **HTTP & validation (`src/server.ts`)**: `createApp` runs database migrations, wires `express.json()`, and registers `POST /orders`, `GET /orders`, and `GET /health`. Request bodies and query parameters are validated before calling `OrderRepository`. An error-handling middleware returns `400` (`{ "error": "Malformed JSON body" }`) for invalid JSON and `500` (`{ "error": "Internal server error" }`) for unhandled errors.
2. **Persistence (`src/repositories/orderRepository.ts`)**: `OrderRepository` uses `better-sqlite3` prepared statements and transactions to insert orders and their items atomically, count orders, and query paginated orders with their items.
3. **Database & migrations (`src/db/connection.ts`, `src/db/migrate.ts`)**: `createConnection` opens the SQLite database at `DB_PATH` (default `orders.db`) with `foreign_keys = ON`. `migrate` tracks applied versions in `schema_migrations` and runs pending migrations inside transactions.

## API Reference

### `GET /health`

Returns `200 OK`:

```json
{ "status": "ok" }
```

### `POST /orders`

Creates an order with status `"Pending"` and generated UUIDs for the order and each item.

Request body:

- `customerId` (string, required, non-empty)
- `totalAmount` (number, required, `>= 0`)
- `items` (array, required, at least 1 item):
  - `productId` (string, required, non-empty)
  - `quantity` (integer, required, `>= 1`)
  - `unitPrice` (number, required, `>= 0`)

Example request:

```bash
curl -X POST http://localhost:3000/orders \
  -H "Content-Type: application/json" \
  -d '{
    "customerId": "cust-1",
    "totalAmount": 25.5,
    "items": [{ "productId": "prod-1", "quantity": 2, "unitPrice": 12.75 }]
  }'
```

`201 Created` returns the created `Order` object (`id`, `customerId`, `totalAmount`, `status`, `createdAt`, `items`).

`400 Bad Request` on validation failure:

```json
{
  "error": "customerId is required and must be a non-empty string; ...",
  "errors": ["customerId is required and must be a non-empty string", "..."]
}
```

### `GET /orders`

Returns a paginated list of orders sorted by `created_at DESC, id`.

Query parameters:

- `page` (integer `>= 1`, default `1`)
- `pageSize` (integer `1`–`100`, default `10`, max `100`)
- `status` (non-empty string, optional)

> Note: The current repository query uses `OFFSET page * pageSize`, so `page=1` skips the first `pageSize` orders.

`200 OK` response:

```json
{
  "result": [],
  "total": 0
}
```

`400 Bad Request` is returned with `{ "error": "...", "errors": [...] }` when `page`, `pageSize`, or `status` is invalid.

## Data Model

Migrations are tracked in `schema_migrations` (`version`, `name`, `applied_at`). Version `1` (`create_orders`) creates:

- `orders`: `id` (TEXT PK), `customer_id` (TEXT), `total_amount` (REAL `>= 0`), `status` (TEXT, default `'Pending'`), `created_at` (TEXT). Indexed on `customer_id` (`idx_orders_customer_id`) and `status` (`idx_orders_status`).
- `order_items`: `id` (TEXT PK), `order_id` (TEXT, FK → `orders.id` with `ON DELETE CASCADE`), `product_id` (TEXT), `quantity` (INTEGER `> 0`), `unit_price` (REAL `>= 0`). Indexed on `order_id` (`idx_order_items_order_id`).

## Project layout

- `src/server.ts` – Express app and route handlers.
- `src/db/` – SQLite connection and migrations.
- `src/repositories/orderRepository.ts` – transactional order persistence.
- `src/models/order.ts` – order types.
- `docs/openapi.yaml` – OpenAPI 3 specification for the HTTP API.
- `tests/orders.spec.ts` – Vitest + supertest integration tests.
