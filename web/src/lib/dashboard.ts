export interface Order {
  id: string;
  customerId: string;
  totalAmount: number;
  status: string;
  createdAt: string;
  items: { id: string; productId: string; quantity: number; unitPrice: number }[];
}

export interface MonthlyRevenue {
  month: string; // YYYY-MM
  revenue: number;
}

export interface Delivery {
  Id: string;
  Subject: string;
  StartTime: Date;
  EndTime: Date;
}

export const DELIVERY_LEAD_DAYS = 3;
const DELIVERY_HOUR = 10;

/** Sums totalAmount per calendar month (UTC) of createdAt, sorted ascending. */
export function revenueByMonth(orders: Order[]): MonthlyRevenue[] {
  const totals = new Map<string, number>();
  for (const o of orders) {
    const month = o.createdAt.slice(0, 7);
    totals.set(month, (totals.get(month) ?? 0) + o.totalAmount);
  }
  return [...totals.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, revenue]) => ({ month, revenue: Math.round(revenue * 100) / 100 }));
}

/** The API has no delivery date, so delivery is planned DELIVERY_LEAD_DAYS after createdAt, 10:00-11:00 local. */
export function deliveriesFromOrders(orders: Order[]): Delivery[] {
  return orders.map((o) => {
    const start = new Date(o.createdAt);
    start.setDate(start.getDate() + DELIVERY_LEAD_DAYS);
    start.setHours(DELIVERY_HOUR, 0, 0, 0);
    const end = new Date(start);
    end.setHours(DELIVERY_HOUR + 1);
    return { Id: o.id, Subject: `Order ${o.id.slice(0, 8)} – ${o.customerId}`, StartTime: start, EndTime: end };
  });
}
