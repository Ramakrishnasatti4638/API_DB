import { render, screen } from '@testing-library/react';
import { App } from '../src/App';

vi.mock('../src/components/OrdersDashboard', () => ({
  OrdersDashboard: ({ orders }: { orders: unknown[] }) => <div>dashboard with {orders.length} orders</div>,
}));

afterEach(() => vi.unstubAllGlobals());

it('renders the dashboard once orders load', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok: true, status: 200,
    json: async () => ({ result: [{ id: 'a' }], total: 1 }),
  }));
  render(<App />);
  expect(screen.getByText(/loading/i)).toBeInTheDocument();
  expect(await screen.findByText('dashboard with 1 orders')).toBeInTheDocument();
});

it('shows an error when the API fails', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500, json: async () => ({}) }));
  render(<App />);
  expect(await screen.findByRole('alert')).toHaveTextContent('HTTP 500');
});
