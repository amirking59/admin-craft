import { m } from "@/paraglide/messages.js";
import { CellTooltip } from "@/components/data-table/components/cell-tooltip";
import { DataTableSortHeader, getAriaSort } from "@/components/data-table/components/sort-header";
import { useTableContext } from "@/components/data-table/table-context";
import { DataTableFeatures } from "@/components/data-table/types";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ColumnMeta, flexRender, RowData } from "@tanstack/react-table";
import { cn } from "@/lib/utils";
import { useLocation } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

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

/**
 * The rows, straight on the page: no box around them, hairlines between them, and a quiet header of small muted names.
 * The same on a phone, one line per row: columns marked `showFrom` drop out as the table narrows.
 * Fixed layout: every column is its `size` and the `grow` one takes what's left, whatever the rows hold, so nothing
 * moves as they load or the page turns. A cell's content that doesn't fit is cut off, not let push its column wider.
 * Rows are `rowHeight` tall, loaded or loading: no padding above and below a cell to push them taller.
 * Each row is a `group/row`, so a cell can show its controls on hover only (see RowActions).
 * It takes the height it's given and the rows scroll in it, under the column names, which stay (as in Linear); given
 * none (a phone), it's as tall as its rows and the page scrolls.
 */
export function TableView({ isLoading, rowHeight, empty = m.table_no_results() }: TableViewProps) {
  const { table } = useTableContext();
  const ref = useRef<HTMLDivElement>(null);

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
      <Table className="table-fixed tabular-nums">
        <TableHeader className="sticky top-0 z-10 bg-background">
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id} className="hover:bg-transparent">
              {headerGroup.headers.map((header) => (
                <TableHead
                  key={header.id}
                  aria-sort={getAriaSort(header.column)}
                  className={cn(
                    // Its line under it as a shadow: a collapsed border stays behind when the header sticks.
                    "h-9 text-xs font-normal text-muted-foreground shadow-[inset_0_-1px_0_var(--color-border)]",
                    !header.column.columnDef.meta?.grow && "w-(--size)",
                    columnClass(header.column.columnDef.meta),
                  )}
                  style={{ "--size": `${header.getSize()}px` } as React.CSSProperties}
                >
                  {header.isPlaceholder ? null : (
                    <DataTableSortHeader column={header.column}>
                      {flexRender(header.column.columnDef.header, header.getContext())}
                    </DataTableSortHeader>
                  )}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {isLoading ? (
            Array.from({ length: table.state.pagination.pageSize }).map((_, index) => (
              <TableRow key={index} style={{ height: rowHeight }}>
                {table.getVisibleLeafColumns().map((column) => (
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
                data-state={row.getIsSelected() ? "selected" : undefined}
                className="group/row border-border/60"
                style={{ height: rowHeight }}
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    className={cn(
                      // Cut off what doesn't fit, but not a checkbox's, whose click area reaches past its box.
                      "py-0 [&:not(:has([role=checkbox]))]:overflow-hidden",
                      columnClass(cell.column.columnDef.meta),
                    )}
                  >
                    <CellTooltip cell={cell}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</CellTooltip>
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={table.getVisibleLeafColumns().length} className="h-32 text-center">
                <div className="flex flex-col items-center gap-3 text-muted-foreground">{empty}</div>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
