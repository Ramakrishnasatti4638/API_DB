# Orders API

A small Express + TypeScript HTTP API for creating and listing orders. Orders and their line items are persisted in SQLite (`better-sqlite3`). It exposes `POST /orders`, `GET /orders` and `GET /health`, with OpenAPI documentation in [`docs/openapi.yaml`](docs/openapi.yaml) and a Vitest test suite in `tests/orders.spec.ts`.

## Architecture

```mermaid
flowchart LR
  C[Client] --> S[server.ts: parse, validate, route]
  S -->|invalid input| E[400 response]
  S --> R[orderRepository.ts: create, list, count]
  R --> D[(SQLite)]
  N[connection.ts: open database] --> D
  M[migrate.ts: run at createApp] --> D
```

1. `createApp` in `src/server.ts` opens the database (`src/db/connection.ts`, with foreign keys on), applies pending migrations (`src/db/migrate.ts`) and registers the routes.
2. A request body is parsed as JSON. The route handler validates the body or query parameters and answers `400` if they are invalid.
3. Valid requests go to `OrderRepository` (`src/repositories/orderRepository.ts`), which runs the SQL. An order and its items are inserted in one transaction.
4. Errors that reach the Express error handler become a JSON error response.

## API

The full contract is in [`docs/openapi.yaml`](docs/openapi.yaml). Where the code differs from it, see [Known issues](#known-issues).

### `POST /orders`

| Field | Rule |
|---|---|
| `customerId` | Required, non-empty string |
| `totalAmount` | Required, number >= 0. Stored as sent; not checked against the items |
| `items` | Required, non-empty array |
| `items[].productId` | Required, non-empty string |
| `items[].quantity` | Required, whole number >= 1 |
| `items[].unitPrice` | Required, number >= 0 |

```json
{
  "customerId": "c-1",
  "totalAmount": 39.98,
  "items": [{ "productId": "p-1", "quantity": 2, "unitPrice": 19.99 }]
}
```

Returns `201` with the stored order: `id`, `customerId`, `totalAmount`, `status` (`Pending`), `createdAt` and `items` (each with `id`, `productId`, `quantity`, `unitPrice`).

### `GET /orders`

| Query parameter | Rule |
|---|---|
| `page` | Integer >= 1, default 1 |
| `pageSize` | Integer from 1 to 100, default 10 |
| `status` | Optional, non-empty string; returns only orders with that status |

Returns `200` with `{ "result": [ ...orders ], "total": n }`. Orders are sorted newest first, and `total` counts every order matching the filter.

### `GET /health`

Returns `200` with `{ "status": "ok" }`.

### Errors

| Status | When | Body |
|---|---|---|
| `400` | Invalid body or query parameters | `{ "error": "...", "errors": ["..."] }` |
| `400` | Malformed JSON | `{ "error": "Malformed JSON body" }` |
| `500` | Any other failure, including database errors | `{ "error": "Internal server error" }` |

## Data model

| Table | Columns |
|---|---|
| `orders` | `id`, `customer_id`, `total_amount` (>= 0), `status` (default `Pending`), `created_at` |
| `order_items` | `id`, `order_id` (references `orders`, deleted with its order), `product_id`, `quantity` (> 0), `unit_price` (>= 0) |
| `schema_migrations` | `version`, `name`, `applied_at` |

Migrations are listed in `src/db/migrate.ts`. Each one not yet recorded in `schema_migrations` runs in a transaction when the app is created. To change the schema, add an entry with a new version number.

## Requirements

- Node.js >= 22 (required by `better-sqlite3`)

## Setup

```bash
npm install
```

## Run

```bash
npm run dev
```

The server listens on `http://localhost:3000` by default.

To run the compiled build:

```bash
npm run build
npm start
```

## Configuration

| Environment variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | Port the server listens on |
| `DB_PATH` | `orders.db` | SQLite database file |

When `NODE_ENV` is `test`, importing `src/server.ts` does not start a server.

| Script | What it does |
|---|---|
| `npm run dev` | Runs `src/server.ts` with `tsx` |
| `npm run build` | Compiles `src/` to `dist/` with `tsc` |
| `npm start` | Runs `dist/server.js` |
| `npm test` | Runs the Vitest suite once |

## Test

```bash
npm test
```

## Project layout

- `src/server.ts` – Express app and route handlers.
- `src/db/` – SQLite connection and migrations.
- `src/repositories/orderRepository.ts` – transactional order persistence.
- `src/models/order.ts` – order types.
- `docs/openapi.yaml` – OpenAPI 3 specification for the HTTP API.
- `tests/orders.spec.ts` – Vitest + supertest integration tests.

## Known issues

- **`GET /orders` skips the first page.** `getOrders` uses the offset `page * pageSize` although pages start at 1, so `page=1` returns the second page. With a single order, the response is `{ "result": [], "total": 1 }`. Three tests fail because of this: "returns orders with items and total", "paginates" and "filters by status".
- **An oversized request body returns `500`, not `413`.** The error handler treats a body over the JSON parser's size limit (100 KB by default) as an internal error.
