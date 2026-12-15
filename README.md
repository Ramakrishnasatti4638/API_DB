# Orders API

A small Express + TypeScript HTTP API exposing `POST /orders` and `GET /orders` endpoints persisted in SQLite (`better-sqlite3`; file set by `DB_PATH`, default `orders.db`), with
OpenAPI documentation in `docs/openapi.yaml` and a Vitest test suite in
`tests/orders.spec.ts`.

## What the API does

The Orders API lets a client create customer orders and read them back. Each order has a customer, a total amount, one or more items, a status (`Pending` for new orders) and a creation time. Orders are stored in a local SQLite database, so they survive restarts.

### Endpoints

| Method | Path | Purpose |
| ------ | ---- | ------- |
| `POST` | `/orders` | Create an order. Returns `201` with the created order. |
| `GET` | `/orders` | List orders, newest first. Returns `200` with `{ result, total }`. |
| `GET` | `/health` | Liveness check. Returns `200` with `{ status: "ok" }`. |

**Creating an order.** The body must be a JSON object with:

- `customerId`: non-empty string.
- `totalAmount`: number, `>= 0`.
- `items`: array with at least one item. Each item has `productId` (non-empty string), `quantity` (whole number, `>= 1`) and `unitPrice` (number, `>= 0`).

**Listing orders.** Query parameters are optional:

- `page`: integer, `>= 1`. Default `1`. Pages are 1-based, as described in `docs/openapi.yaml`.
- `pageSize`: integer, `>= 1` and `<= 100`. Default `10`.
- `status`: non-empty string. Returns only orders with exactly this status.

`total` is the number of orders matching `status` (all orders when it is omitted), not the size of the page.

**Errors.**

- `400` with `{ error, errors }` when the body or a query parameter is invalid. `error` joins the messages in `errors`.
- `400` with `{ error: "Malformed JSON body" }` when the request body is not valid JSON.
- `500` with `{ error: "Internal server error" }` for any other failure. The details are logged on the server only.

## How the code is organised

A request passes through four parts:

1. **`src/server.ts`** creates the Express app (`createApp`), registers the routes, validates input and maps errors to HTTP responses. It also starts the server unless `NODE_ENV` is `test`.
2. **`src/db/connection.ts`** opens the SQLite database through `better-sqlite3`. The file is set by `DB_PATH` (default `orders.db`).
3. **`src/db/migrate.ts`** creates the `orders` and `order_items` tables and records applied versions in `schema_migrations`. `createApp` runs it on start-up, so the schema is ready before the first request.
4. **`src/repositories/orderRepository.ts`** reads and writes orders. Creating an order inserts the order and its items in one transaction, so a failed insert leaves no partial order. The types it passes around (`Order`, `OrderItem`, `CreateOrderDTO`, `OrderQuery`) are in **`src/models/order.ts`**.

The flow for `POST /orders` is: the route checks the body (`validateCreateOrder`), the repository writes the order in a transaction, and the route returns it with `201`. For `GET /orders`, the route checks `page`, `pageSize` and `status`, the repository reads one page of orders and their items, and the route adds `total` from a count query.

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

## Documentation

- [`docs/openapi.yaml`](docs/openapi.yaml) is the HTTP API reference (OpenAPI 3): every endpoint, parameter, request body and response.
- [`tests/orders.spec.ts`](tests/orders.spec.ts) holds the executable examples of behaviour: Vitest and supertest tests that call the API and check the responses.

## Project layout

- `src/server.ts` – Express app and route handlers.
- `src/db/` – SQLite connection and migrations.
- `src/repositories/orderRepository.ts` – transactional order persistence.
- `src/models/order.ts` – order types.
- `docs/openapi.yaml` – OpenAPI 3 specification for the HTTP API.
- `tests/orders.spec.ts` – Vitest + supertest integration tests.
