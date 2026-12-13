import { deliveriesFromOrders, revenueByMonth, type Order } from '../src/lib/dashboard';
import { fetchAllOrders } from '../src/api/orders';

const order = (id: string, createdAt: string, totalAmount: number): Order => ({
  id, customerId: 'c1', totalAmount, status: 'Pending', createdAt, items: [],
});

describe('revenueByMonth', () => {
  it('sums per month and sorts ascending', () => {
    const r = revenueByMonth([
      order('a', '2024-03-05T10:00:00Z', 10.1),
      order('b', '2024-01-20T10:00:00Z', 5),
      order('c', '2024-03-31T23:00:00Z', 20.2),
    ]);
    expect(r).toEqual([
      { month: '2024-01', revenue: 5 },
      { month: '2024-03', revenue: 30.3 },
    ]);
  });
  it('returns empty for no orders', () => expect(revenueByMonth([])).toEqual([]));
});

describe('deliveriesFromOrders', () => {
  it('plans a one-hour delivery 3 days after creation', () => {
    const [d] = deliveriesFromOrders([order('abcdef123456', '2024-03-05T12:00:00', 1)]);
    expect(d.StartTime.getDate()).toBe(8);
    expect(d.StartTime.getHours()).toBe(10);
    expect(d.EndTime.getTime() - d.StartTime.getTime()).toBe(3600_000);
    expect(d.Subject).toContain('abcdef12');
  });
});

describe('fetchAllOrders', () => {
  const resp = (body: unknown, ok = true, status = 200) =>
    ({ ok, status, json: async () => body }) as Response;

  it('walks pages until total is reached', async () => {
    const f = vi.fn()
      .mockResolvedValueOnce(resp({ result: [order('a', '2024-01-01T00:00:00Z', 1)], total: 2 }))
      .mockResolvedValueOnce(resp({ result: [order('b', '2024-01-02T00:00:00Z', 1)], total: 2 }));
    const all = await fetchAllOrders(f as unknown as typeof fetch);
    expect(all.map((o) => o.id)).toEqual(['a', 'b']);
    expect(f.mock.calls[1][0]).toBe('/orders?page=2&pageSize=100');
  });
  it('throws on HTTP error', async () => {
    const f = vi.fn().mockResolvedValue(resp({}, false, 500));
    await expect(fetchAllOrders(f as unknown as typeof fetch)).rejects.toThrow('HTTP 500');
  });
});
