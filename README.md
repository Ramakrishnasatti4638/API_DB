# Orders API

A small Express + TypeScript HTTP API exposing `POST /orders` and `GET /orders` endpoints persisted in SQLite (`better-sqlite3`; file set by `DB_PATH`, default `orders.db`), with
OpenAPI documentation in `docs/openapi.yaml` and a Vitest test suite in
`tests/orders.spec.ts`.

## Architecture

A request passes through these layers:

1. `src/server.ts` – `createApp` runs the database migrations and builds the Express app. It parses the JSON body, validates the body or query string, answers 400 for invalid input and passes valid requests to the repository. An error handler turns other failures into JSON responses.
2. `src/repositories/orderRepository.ts` – creates, lists and counts orders. An order and its items are inserted in one transaction, so a failure saves nothing.
3. `src/db/` – `connection.ts` opens the SQLite database with foreign keys enabled; `migrate.ts` applies the schema.

`src/models/order.ts` holds the shared types. The server starts listening when `src/server.ts` is loaded, unless `NODE_ENV` is `test`; tests call `createApp` with their own database.

## API

The full contract is in [`docs/openapi.yaml`](docs/openapi.yaml). Send request bodies as `Content-Type: application/json`.

### `POST /orders`

Creates an order.

| Body field | Rule |
| --- | --- |
| `customerId` | non-empty string |
| `totalAmount` | number, 0 or more; stored as sent, not checked against the items |
| `items` | array with at least one item |
| `items[].productId` | non-empty string |
| `items[].quantity` | whole number, 1 or more |
| `items[].unitPrice` | number, 0 or more |

```json
{
  "customerId": "cust-1",
  "items": [{ "productId": "p-1", "quantity": 2, "unitPrice": 9.99 }],
  "totalAmount": 19.98
}
```

Returns `201` with the saved order: the fields above plus `id`, `status` (`Pending`), `createdAt` (ISO 8601) and an `id` on each item.

### `GET /orders`

Lists orders with their items, newest first.

| Query parameter | Default | Rule |
| --- | --- | --- |
| `page` | 1 | whole number, 1 or more |
| `pageSize` | 10 | whole number, 1 to 100 |
| `status` | none | non-empty string; returns only orders with exactly this status |

Returns `200` with `{ "result": [...], "total": n }`: `result` holds the orders of the page and `total` counts all orders matching `status`. Paging currently has a defect, see [Known issues](#known-issues).

### `GET /health`

Returns `200` with `{ "status": "ok" }`.

### Errors

| Status | Cause | Body |
| --- | --- | --- |
| 400 | invalid body or query parameter | `{ "error": "...", "errors": ["..."] }` |
| 400 | malformed JSON | `{ "error": "Malformed JSON body" }` |
| 500 | any other failure, including database errors | `{ "error": "Internal server error" }` |

## Data model

- `orders`: `id`, `customer_id`, `total_amount` (0 or more), `status` (default `Pending`), `created_at`.
- `order_items`: `id`, `order_id` (items are deleted with their order), `product_id`, `quantity` (above 0), `unit_price` (0 or more).
- `schema_migrations`: `version`, `name`, `applied_at`. `createApp` applies each migration in `src/db/migrate.ts` that is not yet recorded here.

No endpoint changes an order's status.

## Requirements

- Node.js >= 22 (required by the locked version of `better-sqlite3`)

## Setup

```bash
npm install
```

`better-sqlite3` is a native module. If it has to be compiled during installation, you need a C++ build toolchain (on Windows, the Visual Studio C++ build tools).

## Configuration

| Environment variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | port the server listens on |
| `DB_PATH` | `orders.db` | SQLite database file |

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

| Script | What it does |
| --- | --- |
| `npm run dev` | runs `src/server.ts` with `tsx` |
| `npm run build` | compiles `src/` to `dist/` with `tsc` |
| `npm start` | runs `dist/server.js` |
| `npm test` | runs the Vitest suite once |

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

- `GET /orders` skips the first page: the repository uses `page * pageSize` as the offset although pages start at 1, so `page=1` returns what should be page 2.
- A request body over the JSON parser's size limit returns `500` instead of `413`.
