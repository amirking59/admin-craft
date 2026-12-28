import { m } from "@/paraglide/messages.js";
import { ColumnDef, Row, RowData } from "@tanstack/react-table";
import { useState } from "react";
import { Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { BulkRunDialog } from "@/components/data-table/components/bulk-run-dialog";
import { BulkAction, DataTableFeatures } from "@/components/data-table/types";
import { useTableContext } from "@/components/data-table/table-context";
import { columnLabel } from "@/components/data-table/utils";
import { cn, formatNumber } from "@/lib/utils";

/**
 * The first column of a table whose rows can be picked: a checkbox per row, and one in the header for the whole page.
 * A row's shows on hover; once any row is picked, all show.
 */
export const selectColumn = <TData extends RowData>(): ColumnDef<DataTableFeatures, TData> => ({
  id: "select",
  enableHiding: false,
  size: 32,
  header: ({ table }) => (
    <Checkbox
      aria-label={m.table_select_all()}
      checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")}
      onCheckedChange={(checked) => table.toggleAllPageRowsSelected(checked === true)}
    />
  ),
  cell: ({ row, table }) => (
    <Checkbox
      aria-label={m.table_select_row()}
      checked={row.getIsSelected()}
      onCheckedChange={(checked) => row.toggleSelected(checked === true)}
      className={cn(
        "opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100",
        table.getSelectedRowModel().rows.length > 0 && "opacity-100",
      )}
    />
  ),
});

// A leading = + - @ makes a spreadsheet run the text as a formula; a quote in front keeps it text.
const csvCell = (value: unknown) => {
  const text = String(value ?? "");
  const safe = typeof value === "string" && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
};

/**
 * Saves `rows` as `<name>.csv`: the visible columns that hold a value (their accessor's, e.g. 1250.5, not the cell's
 * "1,250.50"), under their names.
 */
function downloadCsv<TData extends RowData>(name: string, rows: Row<DataTableFeatures, TData>[]) {
  const columns = rows[0]
    .getAllCells()
    .map((cell) => cell.column)
    .filter((c) => c.getIsVisible() && c.accessorFn);
  const lines = [columns.map(columnLabel), ...rows.map((row) => columns.map((column) => row.getValue(column.id)))];
  // A BOM first, so Excel reads it as UTF-8 (Persian and Arabic names).
  const csv = String.fromCharCode(0xfeff) + lines.map((line) => line.map(csvCell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  Object.assign(document.createElement("a"), { href: url, download: `${name}.csv` }).click();
  URL.revokeObjectURL(url);
}

interface BulkBarProps<TData extends RowData> {
  /** The export's file name, without ".csv". */
  name: string;
  /** What else to do with the picked rows. */
  actions: BulkAction<TData>[];
  /** What a row is called in an action's dialog; its id by default. */
  labelOf?: (row: TData) => string;
  /** After an action has run: reload the rows. */
  onRan: () => unknown;
}

/**
 * While rows are picked: how many, Export, the table's own actions and a ✕ to drop the pick. It lies over DataTable's footer, in place of
 * the pages, so it takes no room of its own and nothing moves when it comes or goes. Always there, hidden (and inert)
 * while nothing is picked, so it can rise in and sink out rather than blink.
 */
export function BulkBar<TData extends RowData>({ name, actions, labelOf, onRan }: BulkBarProps<TData>) {
  const { table } = useTableContext<TData>();
  const rows = table.getSelectedRowModel().rows;
  const open = rows.length > 0;
  // The last count stays while it sinks out, rather than dropping to "0 selected" under the eye.
  const [count, setCount] = useState(0);
  if (open && rows.length !== count) setCount(rows.length);

  // The action that was pressed, with the rows picked then. It stays while its dialog closes.
  const [job, setJob] = useState<{ action: BulkAction<TData>; rows: typeof rows } | null>(null);
  const [asking, setAsking] = useState(false);

  const clear = () => table.resetRowSelection(true);

  return (
    <>
      <div
        role="toolbar"
        inert={!open}
        aria-label={m.table_x_selected({ count: formatNumber(count) })}
        className={cn(
          "absolute inset-x-0 mx-auto flex w-fit items-center gap-1 rounded-lg border bg-popover p-1 ps-3 text-sm text-popover-foreground shadow-md transition-[opacity,translate,visibility] duration-150 ease-out",
          !open && "invisible translate-y-2 opacity-0 ease-in-out motion-reduce:translate-y-0",
        )}
      >
        <span className="pe-2 tabular-nums">{m.table_x_selected({ count: formatNumber(count) })}</span>
        <Separator orientation="vertical" className="my-1.5" />
        <Button variant="ghost" size="sm" onClick={() => downloadCsv(name, rows)}>
          <Download data-icon="inline-start" />
          {m.table_export()}
        </Button>
        {actions.map((action) => (
          <Button
            key={action.label()}
            variant="ghost"
            size="sm"
            className={cn(action.destructive && "text-destructive hover:text-destructive")}
            onClick={() => {
              setJob({ action, rows });
              setAsking(true);
            }}
          >
            <action.icon data-icon="inline-start" />
            {action.label()}
          </Button>
        ))}
        <Button variant="ghost" size="icon-sm" aria-label={m.table_clear_selection()} onClick={clear}>
          <X />
        </Button>
      </div>

      {/* Out of the bar, which goes inert once the rows it ran for are gone. */}
      {job && (
        <BulkRunDialog
          action={job.action}
          rows={job.rows.map(({ id, original }) => ({ id, label: labelOf?.(original) ?? id, original }))}
          open={asking}
          onClose={(ran) => {
            setAsking(false);
            if (ran) clear();
          }}
          onCloseComplete={() => setJob(null)}
          onRan={onRan}
        />
      )}
    </>
  );
}
