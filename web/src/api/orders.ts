import type { Order } from '../lib/dashboard';

const PAGE_SIZE = 100;

interface OrdersResponse {
  result: Order[];
  total: number;
}

/** Fetches every order from GET /orders by walking all pages. */
export async function fetchAllOrders(fetchImpl: typeof fetch = fetch): Promise<Order[]> {
  const all: Order[] = [];
  let total = Infinity;
  for (let page = 1; all.length < total; page++) {
    const res = await fetchImpl(`/orders?page=${page}&pageSize=${PAGE_SIZE}`);
    if (!res.ok) throw new Error(`Failed to load orders (HTTP ${res.status})`);
    const body = (await res.json()) as OrdersResponse;
    total = body.total;
    if (body.result.length === 0) break;
    all.push(...body.result);
  }
  return all;
}
