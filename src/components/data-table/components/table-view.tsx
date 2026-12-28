import { m } from "@/paraglide/messages.js";
import { CellTooltip } from "@/components/data-table/components/cell-tooltip";
import { ColumnFilter, ResetColumnFilters } from "@/components/data-table/components/column-filter";
import { useHasColumnFilters } from "@/components/data-table/components/filter-bar";
import { ResizeHandle } from "@/components/data-table/components/resize-handle";
import { DataTableSortHeader, getAriaSort } from "@/components/data-table/components/sort-header";
import { useTableContext } from "@/components/data-table/table-context";
import { DataTableFeatures } from "@/components/data-table/types";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ColumnMeta, flexRender, RowData } from "@tanstack/react-table";
import { cn } from "@/lib/utils";
import { useLocation } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

interface TableViewProps {
  isLoading: boolean;
  rowHeight: number;
  /** In place of the rows when there are none: why, and what to do about it (e.g. an error and "Try again"). */
  empty?: React.ReactNode;
}

// Container queries, on the table's own width (see `meta.showFrom`). Written out whole, so Tailwind finds them.
const HIDDEN_BELOW = { sm: "@max-md:hidden", md: "@max-2xl:hidden", lg: "@max-4xl:hidden" } as const;

/** A column's classes, on its header and every cell alike: left out below its `showFrom`, and lined up on the end. */
const columnClass = (meta?: ColumnMeta<DataTableFeatures, RowData>) =>
  cn(meta?.showFrom && HIDDEN_BELOW[meta.showFrom], meta?.align === "end" && "text-end");

/** While a column's edge is dragged, a line down the whole of it: on its header and every cell. */
const RESIZE_LINE =
  "relative after:pointer-events-none after:absolute after:inset-y-0 after:end-0 after:w-0.5 after:bg-primary";

/** The least room a `grow` column is left before the table scrolls sideways. */
const GROW_MIN = 96;

/**
 * The rows, straight on the page: no box around them, hairlines between them, and a quiet header of small muted names.
 * The same on a phone, one line per row: columns marked `showFrom` drop out as the table narrows.
 * Fixed layout: every column is its `size` and the `grow` one takes what's left, whatever the rows hold, so nothing
 * moves as they load or the page turns. A cell's content that doesn't fit is cut off, not let push its column wider.
 * A column's end edge can be dragged (see ResizeHandle). Once the `grow` one has a width of its own, the last column
 * takes what's left instead.
 * Rows are `rowHeight` tall, loaded or loading: no padding above and below a cell to push them taller.
 * Each row is a `group/row`, so a cell can show its controls on hover only (see RowActions).
 * It takes the height it's given and the rows scroll in it, under the column names, which stay (as in Linear); given
 * none (a phone), it's as tall as its rows and the page scrolls.
 */
export function TableView({ isLoading, rowHeight, empty = m.table_no_results() }: TableViewProps) {
  const { table } = useTableContext();
  const ref = useRef<HTMLDivElement>(null);
  // The column whose edge is being dragged.
  const [resizing, setResizing] = useState<string | null>(null);

  const hasColumnFilters = useHasColumnFilters();
  const columns = table.getVisibleLeafColumns();
  const last = columns.at(-1);
  const sizes = table.state.columnSizing;
  const growing = columns.find((column) => column.columnDef.meta?.grow && !(column.id in sizes));
  // The column with no width, which takes what the others leave; none in a table that has no `grow` one, until a
  // column is resized.
  const filler = growing ?? (Object.keys(sizes).length > 0 ? last : undefined);

  // The table is at least as wide as the columns shown at each step of HIDDEN_BELOW: past that it scrolls sideways,
  // where a fixed layout would squeeze the one with no width to nothing. (`--dragged`: see ResizeHandle.)
  const least = (...steps: (keyof typeof HIDDEN_BELOW)[]) => {
    const width = columns
      .filter(({ columnDef: { meta } }) => !meta?.showFrom || steps.includes(meta.showFrom))
      .reduce((sum, column) => sum + (column === growing ? GROW_MIN : column.getSize()), 0);
    return `calc(${width}px + var(--dragged, 0px))`;
  };

  // Another page, sort or filter (each a change to the URL's search) starts the rows at the top; the first render
  // leaves them where they are.
  const query = useLocation({ select: (location) => location.searchStr });
  const shownQuery = useRef(query);
  useEffect(() => {
    if (query === shownQuery.current) return;
    shownQuery.current = query;
    ref.current?.querySelector("[data-slot=table-container]")?.scrollTo({ top: 0 });
  }, [query]);

  return (
    // The table's box (Table's own `overflow-x-auto`, so it scrolls both ways) takes the height that's left. Its
    // scrollbar's 10px lane is kept, shown or not, so the columns don't move when it comes or goes; and it's out in
    // the page's margin, so the rows still end where the tools above and the pages below do.
    <div
      ref={ref}
      className="@container flex min-h-0 flex-1 flex-col *:data-[slot=table-container]:flex-1 md:*:data-[slot=table-container]:-me-2.5 md:*:data-[slot=table-container]:w-auto md:*:data-[slot=table-container]:[scrollbar-gutter:stable]"
    >
      {/* Tabular figures throughout, so numbers in a column line up digit under digit wherever they sit. */}
      <Table
        className="min-w-(--least) table-fixed tabular-nums @md:min-w-(--least-sm) @2xl:min-w-(--least-md) @4xl:min-w-(--least-lg)"
        style={
          {
            "--least": least(),
            "--least-sm": least("sm"),
            "--least-md": least("sm", "md"),
            "--least-lg": least("sm", "md", "lg"),
          } as React.CSSProperties
        }
      >
        {/* The line under it is its last cells' shadow, not a border: a collapsed one stays behind when the header
            sticks, and the rows show through the gap. */}
        <TableHeader className="sticky top-0 z-10 bg-background [&_tr]:border-b-0 [&_tr:last-child>th]:shadow-[inset_0_-1px_0_var(--color-border)]">
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id} className="hover:bg-transparent">
              {headerGroup.headers.map((header) => (
                <TableHead
                  key={header.id}
                  data-column-id={header.column.id}
                  aria-sort={getAriaSort(header.column)}
                  className={cn(
                    "group/head relative h-9 text-xs font-normal text-muted-foreground",
                    header.column !== filler && "w-(--size)",
                    columnClass(header.column.columnDef.meta),
                    resizing === header.column.id && RESIZE_LINE,
                  )}
                  style={{ "--size": `${header.getSize()}px` } as React.CSSProperties}
                >
                  {header.isPlaceholder ? null : (
                    <DataTableSortHeader column={header.column}>
                      {flexRender(header.column.columnDef.header, header.getContext())}
                    </DataTableSortHeader>
                  )}
                  {/* The columns that hold a value, but not the last, which takes what's left. */}
                  {header.column.accessorFn && header.column !== last && (
                    <ResizeHandle
                      column={header.column}
                      resizing={resizing === header.column.id}
                      onResizingChange={(on) => setResizing(on ? header.column.id : null)}
                    />
                  )}
                </TableHead>
              ))}
            </TableRow>
          ))}
          {hasColumnFilters && (
            <TableRow className="hover:bg-transparent has-aria-expanded:bg-transparent">
              {columns.map((column) => (
                <TableHead
                  key={column.id}
                  className={cn(
                    "h-auto px-1.5 pb-2",
                    columnClass(column.columnDef.meta),
                    resizing === column.id && RESIZE_LINE,
                  )}
                >
                  <ColumnFilter columnId={column.id} />
                  {column === last && !column.accessorFn && <ResetColumnFilters />}
                </TableHead>
              ))}
            </TableRow>
          )}
        </TableHeader>
        <TableBody>
          {isLoading ? (
            Array.from({ length: table.state.pagination.pageSize }).map((_, index) => (
              <TableRow key={index} style={{ height: rowHeight }}>
                {columns.map((column) => (
                  <TableCell key={column.id} className={cn("py-0", columnClass(column.columnDef.meta))}>
                    {/* A block, so the column's `text-end` can't move it: an end column pushes it over. */}
                    <Skeleton className={cn("h-4 w-1/2", column.columnDef.meta?.align === "end" && "ms-auto")} />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : table.getRowModel().rows.length ? (
            table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                data-row-id={row.id}
                data-state={row.getIsSelected() ? "selected" : undefined}
                className="group/row border-border/60"
                style={{ height: rowHeight }}
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    data-column-id={cell.column.id}
                    className={cn(
                      // Cut off what doesn't fit, but not a checkbox's, whose click area reaches past its box.
                      "py-0 [&:not(:has([role=checkbox]))]:overflow-hidden",
                      columnClass(cell.column.columnDef.meta),
                      resizing === cell.column.id && RESIZE_LINE,
                    )}
                  >
                    <CellTooltip cell={cell}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</CellTooltip>
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columns.length} className="h-32 text-center">
                <div className="flex flex-col items-center gap-3 text-muted-foreground">{empty}</div>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
