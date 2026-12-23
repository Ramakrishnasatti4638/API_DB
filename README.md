# Orders API

A small Express + TypeScript HTTP API exposing `POST /orders`, `GET /orders`, and `GET /health` endpoints persisted in SQLite (`better-sqlite3`; file set by `DB_PATH`, default `orders.db`), with OpenAPI documentation in `docs/openapi.yaml` and a Vitest test suite in `tests/orders.spec.ts`.

## Overview & Architecture

```text
Client --> Express (src/server.ts) --> OrderRepository (src/repositories/orderRepository.ts) --> SQLite (better-sqlite3)
                 |                                                                                     ^
                 +--> Error middleware (400 / 500)                                    migrate.ts ------+
```

- **Request flow (`src/server.ts`)**: `createApp` runs pending database migrations, constructs `OrderRepository`, registers `express.json()`, and mounts `POST /orders`, `GET /orders`, and `GET /health`.
- **Validation**: `POST /orders` validates the JSON body with `validateCreateOrder`; `GET /orders` validates `page`, `pageSize`, and `status` query parameters with `parsePositiveInt` and string checks. Invalid inputs return HTTP `400` with `{ error, errors }`.
- **Persistence (`src/repositories/orderRepository.ts`)**: `OrderRepository` writes orders and their line items inside a SQLite transaction, counts matching orders, and queries paginated orders with their items.
- **Error handling**: Malformed JSON bodies return `400` (`{ "error": "Malformed JSON body" }`); unhandled errors are logged and return `500` (`{ "error": "Internal server error" }`).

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
# Development (runs TypeScript directly via tsx)
npm run dev

# Production build and start
npm run build
npm start
```

The server listens on `http://localhost:3000` by default (unless `PORT` is set).

## Test

```bash
npm test
```

## API Reference

### `GET /health`

Health check endpoint.

**Response (`200 OK`):**

```json
{
  "status": "ok"
}
```

### `POST /orders`

Creates a new order with status `"Pending"`.

**Request body:**

```json
{
  "customerId": "cust-1",
  "totalAmount": 25.5,
  "items": [
    {
      "productId": "prod-1",
      "quantity": 2,
      "unitPrice": 12.75
    }
  ]
}
```

- `customerId`: required non-empty string
- `totalAmount`: required finite number `>= 0`
- `items`: required non-empty array of items, each with:
  - `productId`: required non-empty string
  - `quantity`: required integer `>= 1`
  - `unitPrice`: required finite number `>= 0`

**Response (`201 Created`):**

Returns the created order with generated `id`, item `id`s, `status: "Pending"`, and `createdAt` (ISO-8601 timestamp).

**Error response (`400 Bad Request`):**

```json
{
  "error": "customerId is required and must be a non-empty string",
  "errors": ["customerId is required and must be a non-empty string"]
}
```

### `GET /orders`

Returns a paginated list of orders ordered by `created_at DESC, id`.

**Query parameters:**

- `page` (optional): integer `>= 1`, default `1`
- `pageSize` (optional): integer `>= 1` and `<= 100`, default `10`
- `status` (optional): non-empty string to filter by order status

> **Note on current pagination behaviour:** `OrderRepository.getOrders` currently computes `OFFSET page * pageSize` (rather than `(page - 1) * pageSize`), so `page=1` skips the first `pageSize` orders.

**Response (`200 OK`):**

```json
{
  "result": [],
  "total": 0
}
```

## Data Model & Migrations

On startup, `migrate()` in `src/db/migrate.ts` creates a `schema_migrations` table if it does not exist and applies any unapplied migrations inside a transaction. Foreign keys are enabled (`PRAGMA foreign_keys = ON`) in `src/db/connection.ts`.

- `orders`: `id` (TEXT PK), `customer_id` (TEXT), `total_amount` (REAL, `>= 0`), `status` (TEXT, default `'Pending'`), `created_at` (TEXT). Indexed on `customer_id` and `status`.
- `order_items`: `id` (TEXT PK), `order_id` (TEXT FK -> `orders.id` `ON DELETE CASCADE`), `product_id` (TEXT), `quantity` (INTEGER, `> 0`), `unit_price` (REAL, `>= 0`). Indexed on `order_id`.

## Project layout

- `src/server.ts` – Express app and route handlers.
- `src/db/` – SQLite connection and migrations.
- `src/repositories/orderRepository.ts` – transactional order persistence.
- `src/models/order.ts` – order types.
- `docs/openapi.yaml` – OpenAPI 3 specification for the HTTP API.
- `tests/orders.spec.ts` – Vitest + supertest integration tests.
