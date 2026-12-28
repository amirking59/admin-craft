import { m } from "@/paraglide/messages.js";
import { useMemo } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Plus, Trash2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage } from "@/components/ui/avatar";
import { BulkAction, DataTable, DataTableFeatures, FilterDef, MoneyCell, RowActions } from "@/components/data-table";
import { DialogButton } from "@/components/dialog-button";
import { formatNumber, initials } from "@/lib/utils";
import { Order } from "@/features/orders/types";
import { deleteOrder, getOrders, useCustomerOptions, useDeleteOrder, orderStats } from "@/features/orders/services";
import { OrderForm } from "@/features/orders/components/order-form";

// DummyJSON filters carts by customer only.
const filters: FilterDef[] = [
  { name: "customer", label: m.orders_customer, type: "select", useOptions: useCustomerOptions, column: "customer" },
];

// To the cent: the subtraction leaves float dust (14.230000000000004), which an export would carry.
const discountOf = (order: Order) => Math.round((order.total - order.discountedTotal) * 100) / 100;
const orderKey = (order: Order) => String(order.orderId);
const orderLabel = (order: Order) => `#${order.orderId} · ${order.customerName}`;

const bulkActions: BulkAction<Order>[] = [
  { label: m.table_delete, icon: Trash2, destructive: true, run: ({ orderId }) => deleteOrder(orderId, true) },
];

export const OrderTable = () => {
  const { mutateAsync: removeOrder } = useDeleteOrder();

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
            <span className="truncate-auto font-medium">{row.original.customerName}</span>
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
        size: 180,
      },
      {
        accessorKey: "totalQuantity",
        header: m.orders_quantity(),
        enableSorting: true,
        cell: ({ row }) => formatNumber(row.original.totalQuantity),
        size: 72,
        meta: { align: "end", showFrom: "sm" },
      },
      {
        accessorKey: "discountedTotal",
        header: m.orders_total_usd(),
        enableSorting: true,
        // What's paid.
        cell: ({ row }) => <MoneyCell value={row.original.discountedTotal} />,
        size: 120,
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
        size: 48,
        cell: ({ row }) => (
          <RowActions
            item={m.orders_order()}
            edit={(close) => <OrderForm prevData={row.original} onClose={close} />}
            onDelete={() => removeOrder(row.original.orderId)}
          />
        ),
      },
    ],
    [removeOrder],
  );

  return (
    <DataTable
      queryKey="orders"
      queryFn={getOrders}
      columns={columns}
      filters={filters}
      stats={orderStats}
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
      getRowLabel={orderLabel}
      bulkActions={bulkActions}
    />
  );
};
