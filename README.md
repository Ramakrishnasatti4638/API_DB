# Orders API

A small Express + TypeScript HTTP API exposing `POST /orders` and `GET /orders` endpoints persisted in SQLite (`better-sqlite3`; file set by `DB_PATH`, default `orders.db`), with
OpenAPI documentation in `docs/openapi.yaml` and a Vitest test suite in
`tests/orders.spec.ts`.

## Requirements

- Node.js >= 22 (required by `better-sqlite3`)

## Setup

```bash
npm install
```

`better-sqlite3` is a native module. If it has to be compiled during
installation, you need a C++ build toolchain (on Windows, the Visual Studio C++
build tools).

The package ships prebuilt binaries for common platforms, but `npm install` can
still run `node-gyp` and fail on Windows without those tools. In that case, run
`npm install --ignore-scripts` to use the prebuilt binary.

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
| `PORT` | `3000` | HTTP port |
| `DB_PATH` | `orders.db` | SQLite database file |

| Script | Does |
|---|---|
| `npm run dev` | Runs `src/server.ts` with `tsx` |
| `npm run build` | Compiles `src/` to `dist/` with `tsc` |
| `npm start` | Runs `dist/server.js` |
| `npm test` | Runs the Vitest suite once |

## Test

```bash
npm test
```

## Architecture

The service accepts orders with their line items, stores them in SQLite and lists
them page by page. A request passes through these layers:

1. `src/server.ts` parses the JSON body, validates the body or query parameters
   and routes the request. Invalid input is answered with `400` here.
2. `src/repositories/orderRepository.ts` creates, lists and counts orders. An
   order and its items are inserted in one transaction, so a failed insert saves
   nothing.
3. `src/db/connection.ts` opens the database with foreign keys enabled.
   `createApp` runs the migrations in `src/db/migrate.ts` before adding the routes.

`src/models/order.ts` holds the order types.

## API

The full contract is in [`docs/openapi.yaml`](docs/openapi.yaml).

### `POST /orders`

```json
{
  "customerId": "cust-1",
  "items": [{ "productId": "p-1", "quantity": 2, "unitPrice": 9.99 }],
  "totalAmount": 19.98
}
```

| Field | Rule |
|---|---|
| `customerId` | Non-empty string |
| `items` | Array with at least one item |
| `items[].productId` | Non-empty string |
| `items[].quantity` | Whole number, at least 1 |
| `items[].unitPrice` | Number, 0 or more |
| `totalAmount` | Number, 0 or more. Stored as sent; not checked against the items |

All fields are required. The response is `201` with the stored order: the fields
above plus `id`, `status` (`Pending`), `createdAt` (ISO 8601) and an `id` on each
item.

### `GET /orders`

| Query parameter | Default | Rule |
|---|---|---|
| `page` | 1 | Integer, at least 1 |
| `pageSize` | 10 | Integer from 1 to 100 |
| `status` | none | Non-empty string; only orders with exactly this status |

The response is `200` with `{ "result": [...], "total": n }`. `result` holds
orders with their items, newest first; `total` counts all orders that match
`status`. Paging currently skips the first page (see
[Known issues](#known-issues)).

### `GET /health`

Responds `200` with `{ "status": "ok" }`.

### Errors

| Status | When | Body |
|---|---|---|
| `400` | Invalid body or query parameter | `{ "error": "...", "errors": ["..."] }` |
| `400` | Malformed JSON | `{ "error": "Malformed JSON body" }` |
| `500` | Any other failure, including database errors | `{ "error": "Internal server error" }` |

## Data model

| Table | Columns |
|---|---|
| `orders` | `id`, `customer_id`, `total_amount` (0 or more), `status` (default `Pending`), `created_at` |
| `order_items` | `id`, `order_id` (items are deleted with their order), `product_id`, `quantity` (above 0), `unit_price` (0 or more) |
| `schema_migrations` | `version`, `name`, `applied_at` |

At startup, each migration whose version is not yet in `schema_migrations` is
applied in a transaction and recorded there. To change the schema, add a new
entry to `migrations` in `src/db/migrate.ts`.

## Known issues

Where the current code differs from the contract in `docs/openapi.yaml`:

- **`GET /orders` skips the first page.** The repository uses an offset of
  `page * pageSize` while pages start at 1, so `page=1` returns the second page.
  With `pageSize` or fewer matching orders, the default request returns an empty
  `result` although `total` is above 0. The pagination tests expect the correct
  behaviour.
- **An oversized body returns `500`.** A JSON body over the parser's default
  limit (100 kB) should be rejected with `413`, but the error handler reports it
  as an internal server error. The contract lists neither status for this case.
- **`GET /orders` can return `500`** on a database error; the contract lists
  `500` only for `POST /orders`.

## Project layout

- `src/server.ts` – Express app and route handlers.
- `src/db/` – SQLite connection and migrations.
- `src/repositories/orderRepository.ts` – transactional order persistence.
- `src/models/order.ts` – order types.
- `docs/openapi.yaml` – OpenAPI 3 specification for the HTTP API.
- `tests/orders.spec.ts` – Vitest + supertest integration tests.
