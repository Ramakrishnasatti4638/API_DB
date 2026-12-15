# Orders API

A small Express + TypeScript HTTP API exposing `POST /orders`, `GET /orders` and `GET /health` endpoints persisted in SQLite (`better-sqlite3`; file set by `DB_PATH`, default `orders.db`), with
OpenAPI documentation in [`docs/openapi.yaml`](docs/openapi.yaml) and a Vitest test suite in
[`tests/orders.spec.ts`](tests/orders.spec.ts).

## How it works

The API accepts orders (`POST /orders`), lists them page by page (`GET /orders`) and reports liveness (`GET /health`). Orders and their items are stored in SQLite.

A request follows this path:

1. `src/server.ts` builds the Express app, validates the request body or query parameters and routes the request.
2. `src/repositories/orderRepository.ts` runs the database work: it inserts an order and its items in one transaction, and reads pages of orders with their items.
3. `src/db/connection.ts` opens the SQLite database (file set by `DB_PATH`), and `src/db/migrate.ts` creates the `orders` and `order_items` tables on start-up.

The order types (`Order`, `OrderItem`, `CreateOrderDTO`, `OrderQuery`) are in `src/models/order.ts`.

`GET /orders` takes optional `page` (1-based, default 1), `pageSize` (default 10, maximum 100) and `status` query parameters. Its response contains `result` (the page of orders) and `total` (the number of matching orders). The full contract is in `docs/openapi.yaml`.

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

## Project layout

- `src/server.ts` – Express app, request validation and route handlers (`POST /orders`, `GET /orders`, `GET /health`).
- `src/db/connection.ts` – SQLite connection.
- `src/db/migrate.ts` – schema migrations (creates the `orders` and `order_items` tables).
- `src/repositories/orderRepository.ts` – transactional order persistence and paged reads.
- `src/models/order.ts` – order types.
- [`docs/openapi.yaml`](docs/openapi.yaml) – OpenAPI 3 specification for the HTTP API.
- [`tests/orders.spec.ts`](tests/orders.spec.ts) – Vitest + supertest integration tests.
