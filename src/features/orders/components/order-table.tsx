import { m } from "@/paraglide/messages.js";
import { useMemo } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Plus } from "lucide-react";
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage } from "@/components/ui/avatar";
import { DataTable, DataTableFeatures, FilterDef, MoneyCell, RowActions, TableStat } from "@/components/data-table";
import { DialogButton } from "@/components/dialog-button";
import { formatNumber } from "@/lib/utils";
import { Order } from "@/features/orders/types";
import { getOrders, useCustomerOptions, useDeleteOrders } from "@/features/orders/services";
import { OrderForm } from "@/features/orders/components/order-form";

// DummyJSON filters carts by customer only.
const filters: FilterDef[] = [
  { name: "customer", label: m.orders_customer, type: "select", useOptions: useCustomerOptions },
];

const stats: TableStat[] = [
  { key: "orders", label: m.orders_title },
  { key: "units", label: m.orders_units },
  { key: "paid", label: m.orders_paid_usd },
  { key: "discount", label: m.orders_discount_usd },
];

// To the cent: the subtraction leaves float dust (14.230000000000004), which an export would carry.
const discountOf = (order: Order) => Math.round((order.total - order.discountedTotal) * 100) / 100;
const orderKey = (order: Order) => String(order.orderId);
// "Emily Johnson" → "EJ".
const initials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("");

export const OrderTable = () => {
  const { mutateAsync: deleteOrders } = useDeleteOrders();

  // Must be stable: cells render as components (see DataTable), and the delete dialog's state lives in one.
  const columns = useMemo<ColumnDef<DataTableFeatures, Order>[]>(
    () => [
      {
        accessorKey: "orderId",
        header: "#",
        enableSorting: true,
        // The order's number, muted, as an issue key is in a tracker: there to find it by, not to read.
        cell: ({ row }) => <span className="text-muted-foreground">{row.original.orderId}</span>,
        size: 56,
        meta: { label: m.orders_order_id(), showFrom: "sm" },
      },
      {
        id: "customer",
        accessorFn: (order) => order.customerName,
        header: m.orders_customer(),
        // One line: initials and name, with the email on hover.
        cell: ({ row }) => (
          <div className="flex min-w-0 items-center gap-2">
            <Avatar size="sm">
              <AvatarFallback>{initials(row.original.customerName)}</AvatarFallback>
            </Avatar>
            <span className="truncate font-medium">{row.original.customerName}</span>
          </div>
        ),
        meta: { tooltip: (context) => context.row.original.customerEmail, grow: true },
        size: 220,
      },
      {
        id: "items",
        accessorFn: (order) => order.items.length,
        header: m.orders_items(),
        enableSorting: true,
        // A few of its products' pictures, and how many products.
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <AvatarGroup>
              {row.original.items.slice(0, 3).map((item) => (
                <Avatar key={item.productId} size="sm">
                  <AvatarImage src={item.thumbnail} alt="" loading="lazy" />
                  <AvatarFallback>{item.title.charAt(0)}</AvatarFallback>
                </Avatar>
              ))}
            </AvatarGroup>
            <span className="text-muted-foreground">{m.orders_x_products({ x: row.original.items.length })}</span>
          </div>
        ),
        meta: {
          tooltip: (context) => context.row.original.items.map((item) => `${item.quantity} × ${item.title}`).join(", "),
          showFrom: "md",
        },
        size: 220,
      },
      {
        accessorKey: "totalQuantity",
        header: m.orders_quantity(),
        enableSorting: true,
        cell: ({ row }) => formatNumber(row.original.totalQuantity),
        size: 80,
        meta: { align: "end", showFrom: "sm" },
      },
      {
        accessorKey: "discountedTotal",
        header: m.orders_total_usd(),
        enableSorting: true,
        // What's paid.
        cell: ({ row }) => <MoneyCell value={row.original.discountedTotal} />,
        size: 130,
        meta: { align: "end" },
      },
      {
        id: "discount",
        accessorFn: discountOf,
        header: m.orders_discount_usd(),
        // Muted: it's how the total came about, not a figure of its own.
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            <MoneyCell value={discountOf(row.original) || null} />
          </span>
        ),
        size: 120,
        meta: { align: "end", showFrom: "lg" },
      },
      {
        id: "actions",
        enableHiding: false,
        size: 72,
        cell: ({ row }) => (
          <RowActions
            item={m.orders_order()}
            edit={(close) => <OrderForm prevData={row.original} onClose={close} />}
            onDelete={() => deleteOrders([row.original.orderId])}
          />
        ),
      },
    ],
    [deleteOrders],
  );

  return (
    <DataTable
      queryKey="orders"
      queryFn={getOrders}
      columns={columns}
      filters={filters}
      stats={stats}
      title={m.orders_title()}
      actions={[
        <DialogButton
          key="createOrder"
          size="sm"
          icon={Plus}
          title={m.add_item({ item: m.orders_order() })}
          content={(close) => <OrderForm onClose={close} />}
        />,
      ]}
      initialSort={{ desc: false, id: "orderId" }}
      getRowId={orderKey}
      onDeleteRows={(orders) => deleteOrders(orders.map((order) => order.orderId))}
    />
  );
};
