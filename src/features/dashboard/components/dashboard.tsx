import { m } from "@/paraglide/messages.js";
import { useQuery, UseQueryResult } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { MoneyCell, StatStrip } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getOrders, orderStats } from "@/features/orders/services";
import { getProducts } from "@/features/products/services";
import { formatNumber, initials } from "@/lib/utils";

const ROWS = 5;
// As a table's row: 44px, a hairline under it.
const ROW = "flex h-11 items-center gap-3 border-b border-border/60 text-sm last:border-b-0";

/** The home page: the store's totals, then its latest orders beside the products running out. */
export function Dashboard() {
  // Under "orders" and "products", so saving or deleting one on its page refreshes these too.
  const orders = useQuery({
    queryKey: ["orders", "latest"],
    queryFn: () => getOrders({ page: { index: 1, size: ROWS }, sort: "-orderId" }),
  });
  const lowStock = useQuery({
    queryKey: ["products", "low-stock"],
    queryFn: () => getProducts({ page: { index: 1, size: ROWS }, sort: "stock" }),
  });

  return (
    <div className="@container pb-6">
      <h2 className="mb-4 text-xl font-semibold">{m.dashboard_overview()}</h2>
      <StatStrip stats={orderStats} values={orders.data?.additional} loading={orders.isPending} />

      <div className="grid gap-8 @3xl:grid-cols-2">
        <Panel title={m.dashboard_latest_orders()} to="/orders" sort="-orderId" query={orders}>
          {(order) => (
            <li key={order.orderId} className={ROW}>
              <Avatar size="sm">
                <AvatarFallback>{initials(order.customerName)}</AvatarFallback>
              </Avatar>
              <span className="min-w-0 flex-1 truncate-auto font-medium">{order.customerName}</span>
              <span className="text-muted-foreground tabular-nums">#{order.orderId}</span>
              <span className="w-28 text-end tabular-nums">
                <MoneyCell value={order.discountedTotal} currency="USD" />
              </span>
            </li>
          )}
        </Panel>

        <Panel title={m.dashboard_low_stock()} to="/products" sort="stock" query={lowStock}>
          {(product) => (
            <li key={product.productId} className={ROW}>
              <img
                src={product.thumbnail}
                alt=""
                loading="lazy"
                className="size-7 shrink-0 rounded-md bg-muted object-cover"
              />
              <span className="min-w-0 flex-1 truncate-auto font-medium">{product.name}</span>
              <span className="@max-sm:hidden">
                <StatusBadge status={product.availability} />
              </span>
              <span className="min-w-16 shrink-0 text-end whitespace-nowrap text-muted-foreground tabular-nums">
                {m.dashboard_left({ count: formatNumber(product.stock) })}
              </span>
            </li>
          )}
        </Panel>
      </div>
    </div>
  );
}

interface PanelProps<T> {
  title: string;
  /** "View all" opens this page, sorted as the panel is. */
  to: "/orders" | "/products";
  sort: string;
  query: UseQueryResult<{ items: T[] }>;
  children: (item: T) => React.ReactNode;
}

/** A titled list of a few rows, with "View all" to its page; pulses while loading, says so if it fails. */
function Panel<T>({ title, to, sort, query, children }: PanelProps<T>) {
  const note = "flex h-32 flex-col items-center justify-center gap-3 text-sm text-muted-foreground";

  return (
    <section className="min-w-0">
      <div className="mb-1 flex h-8 items-center justify-between gap-2">
        <h3 className="text-sm font-medium">{title}</h3>
        <Link
          to={to}
          search={{ sort }}
          className="flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          {m.dashboard_view_all()}
          <ChevronRight className="size-4 rtl:rotate-180" />
        </Link>
      </div>
      <ul className="border-t border-border/60">
        {query.isPending ? (
          Array.from({ length: ROWS }, (_, index) => (
            <li key={index} className={ROW}>
              <Skeleton className="h-4 w-1/2" />
            </li>
          ))
        ) : query.isError ? (
          <li className={note}>
            {m.table_load_error()}
            <Button variant="outline" size="sm" onClick={() => query.refetch()}>
              {m.try_again()}
            </Button>
          </li>
        ) : query.data.items.length ? (
          query.data.items.map(children)
        ) : (
          <li className={note}>{m.table_no_results()}</li>
        )}
      </ul>
    </section>
  );
}
