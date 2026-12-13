import { useEffect, useState } from 'react';
import { fetchAllOrders } from './api/orders';
import type { Order } from './lib/dashboard';
import { OrdersDashboard } from './components/OrdersDashboard';

export function App() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAllOrders().then(setOrders, (e: Error) => setError(e.message));
  }, []);

  return (
    <main className="dashboard">
      <h1>Orders dashboard</h1>
      {error && <p role="alert" className="error">{error}</p>}
      {!error && !orders && <p>Loading orders…</p>}
      {orders && <OrdersDashboard orders={orders} />}
    </main>
  );
}
