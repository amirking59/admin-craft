import { m } from "@/paraglide/messages.js";
import {
  BulkAction,
  DataTable,
  DataTableFeatures,
  DateCell,
  FilterDef,
  MoneyCell,
  RowActions,
} from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { Thumbnail } from "@/components/thumbnail";
import { TypeBadge } from "@/components/type-badge";
import { deleteProduct, getProducts, useCategoryOptions, useDeleteProduct } from "@/features/products/services";
import { ColumnDef } from "@tanstack/react-table";
import { Plus, Trash2 } from "lucide-react";
import { convertCase, formatNumber } from "@/lib/utils";
import { CATEGORY_ICONS, Product } from "@/features/products/types";
import { DialogButton } from "@/components/dialog-button";
import { ProductForm } from "@/features/products/components/product-form";
import { useMemo } from "react";

// A category's name from its slug ("home-decoration" → "Home Decoration"), as DummyJSON names them.
const categoryName = (slug: string) => convertCase(slug, "title");
const productKey = (product: Product) => String(product.productId);
const productLabel = (product: Product) => product.name;

const bulkActions: BulkAction<Product>[] = [
  { label: m.table_delete, icon: Trash2, destructive: true, run: ({ productId }) => deleteProduct(productId, true) },
];

// DummyJSON searches or lists one category, not both, so picking one clears the other.
const filters: FilterDef[] = [
  {
    name: "q",
    label: m.products_search,
    type: "text",
    pinned: true,
    onValueChange: (form) => {
      if (form.getFieldValue("q")) form.setFieldValue("category", "", { dontRunListeners: true });
    },
  },
  {
    name: "category",
    label: m.products_category,
    type: "select",
    useOptions: useCategoryOptions,
    formatValue: (value) => categoryName(String(value)),
    onValueChange: (form) => {
      if (form.getFieldValue("category")) form.setFieldValue("q", "", { dontRunListeners: true });
    },
  },
];

export const ProductTable = () => {
  const { mutateAsync: removeProduct } = useDeleteProduct();

  // Must be stable: flexRender renders `cell` as a component, so a new function each render remounts
  // every cell and resets its state (e.g. the open delete confirm dialog when the mutation status changes).
  const columns = useMemo<ColumnDef<DataTableFeatures, Product>[]>(
    () => [
      {
        accessorKey: "productId",
        header: "#",
        enableSorting: true,
        // Muted, as an issue key is in a tracker: there to find it by, not to read.
        cell: ({ row }) => <span className="text-muted-foreground">{row.original.productId}</span>,
        size: 56,
        meta: { label: m.products_product_id(), showFrom: "md" },
      },
      {
        accessorKey: "name",
        header: m.products_name(),
        enableSorting: true,
        cell: ({ row }) => (
          <div className="flex min-w-0 items-center gap-2">
            <Thumbnail src={row.original.thumbnail} className="size-7 rounded-md" />
            <span className="truncate-auto font-medium">{row.original.name}</span>
          </div>
        ),
        size: 240,
        meta: {
          tooltip: (context) => context.row.original.description,
          grow: true,
        },
      },
      {
        accessorKey: "category",
        header: m.products_category(),
        cell: ({ row }) => <TypeBadge type={row.original.category} icons={CATEGORY_ICONS} />,
        size: 176,
        meta: { showFrom: "lg" },
      },
      {
        accessorKey: "availability",
        header: m.products_status(),
        cell: ({ row }) => <StatusBadge status={row.original.availability} />,
        size: 128,
        meta: { showFrom: "sm" },
      },
      {
        accessorKey: "price",
        header: m.products_price_usd(),
        enableSorting: true,
        cell: ({ row }) => <MoneyCell value={row.original.price} />,
        size: 100,
        meta: { align: "end" },
      },
      {
        accessorKey: "stock",
        header: m.products_stock(),
        enableSorting: true,
        cell: ({ row }) => formatNumber(row.original.stock),
        size: 88,
        meta: { align: "end", showFrom: "md" },
      },
      {
        accessorKey: "createdAt",
        header: m.products_created(),
        cell: ({ row }) => <DateCell value={row.original.createdAt} time={false} />,
        size: 104,
        meta: { showFrom: "lg" },
      },
      {
        id: "actions",
        enableHiding: false,
        size: 48,
        cell: ({ row }) => (
          <RowActions
            item={m.products_product()}
            edit={(close) => <ProductForm prevData={row.original} onClose={close} />}
            onDelete={() => removeProduct(row.original.productId)}
          />
        ),
      },
    ],
    [removeProduct],
  );

  return (
    <DataTable
      queryKey="products"
      queryFn={getProducts}
      columns={columns}
      filters={filters}
      title={m.products_title()}
      actions={[
        <DialogButton
          key="createProduct"
          size="sm"
          icon={Plus}
          title={m.add_item({ item: m.products_product() })}
          content={(close) => <ProductForm onClose={close} />}
        />,
      ]}
      initialSort={{ desc: false, id: "productId" }}
      getRowId={productKey}
      getRowLabel={productLabel}
      bulkActions={bulkActions}
    />
  );
};
