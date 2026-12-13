import { useMemo, useRef } from 'react';
import { ColumnDirective, ColumnsDirective, ExcelExport, Filter, GridComponent, Inject, Page, Sort, Toolbar } from '@syncfusion/ej2-react-grids';
import type { ToolbarItems } from '@syncfusion/ej2-react-grids';
import { Category, ChartComponent, ColumnSeries, DataLabel, Inject as ChartInject, Legend, SeriesCollectionDirective, SeriesDirective, Tooltip } from '@syncfusion/ej2-react-charts';
import { Day, Inject as ScheduleInject, ScheduleComponent, Week } from '@syncfusion/ej2-react-schedule';
import { deliveriesFromOrders, revenueByMonth, type Order } from '../lib/dashboard';

const toolbar: ToolbarItems[] = ['ExcelExport'];

export function OrdersDashboard({ orders }: { orders: Order[] }) {
  const grid = useRef<GridComponent>(null);
  const revenue = useMemo(() => revenueByMonth(orders), [orders]);
  const deliveries = useMemo(() => deliveriesFromOrders(orders), [orders]);
  const rows = useMemo(
    () => orders.map((o) => ({ ...o, createdAt: new Date(o.createdAt), itemCount: o.items.length })),
    [orders],
  );
  const firstDelivery = deliveries.length ? deliveries[0].StartTime : new Date();

  return (
    <>
      <section className="panel" aria-labelledby="orders-h">
        <h2 id="orders-h">Orders</h2>
        <GridComponent
          ref={grid}
          dataSource={rows}
          allowPaging
          allowSorting
          allowFiltering
          allowExcelExport
          pageSettings={{ pageSize: 10 }}
          filterSettings={{ type: 'Excel' }}
          toolbar={toolbar}
          toolbarClick={(args) => {
            if (args?.item.id?.endsWith('_excelexport')) grid.current?.excelExport({ fileName: 'orders.xlsx' });
          }}
        >
          <ColumnsDirective>
            <ColumnDirective field="id" headerText="Order ID" width="200" isPrimaryKey />
            <ColumnDirective field="customerId" headerText="Customer" width="130" />
            <ColumnDirective field="status" headerText="Status" width="110" />
            <ColumnDirective field="itemCount" headerText="Items" width="90" textAlign="Right" />
            <ColumnDirective field="totalAmount" headerText="Total" width="110" format="C2" textAlign="Right" />
            <ColumnDirective field="createdAt" headerText="Created" width="160" type="datetime" format="yMd" />
          </ColumnsDirective>
          <Inject services={[Page, Sort, Filter, Toolbar, ExcelExport]} />
        </GridComponent>
      </section>

      <section className="panel" aria-labelledby="rev-h">
        <h2 id="rev-h">Revenue by month</h2>
        <ChartComponent
          primaryXAxis={{ valueType: 'Category', title: 'Month' }}
          primaryYAxis={{ title: 'Revenue', labelFormat: 'C0' }}
          tooltip={{ enable: true }}
          legendSettings={{ visible: false }}
        >
          <ChartInject services={[ColumnSeries, Category, Tooltip, DataLabel, Legend]} />
          <SeriesCollectionDirective>
            <SeriesDirective dataSource={revenue} xName="month" yName="revenue" type="Column" name="Revenue" />
          </SeriesCollectionDirective>
        </ChartComponent>
      </section>

      <section className="panel" aria-labelledby="del-h">
        <h2 id="del-h">Deliveries (week)</h2>
        <ScheduleComponent
          height="550px"
          currentView="Week"
          selectedDate={firstDelivery}
          readonly
          eventSettings={{ dataSource: deliveries }}
        >
          <ScheduleInject services={[Day, Week]} />
        </ScheduleComponent>
      </section>
    </>
  );
}
