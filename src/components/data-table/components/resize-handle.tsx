import { m } from "@/paraglide/messages.js";
import { useRef } from "react";
import { flushSync } from "react-dom";
import { Column, RowData } from "@tanstack/react-table";
import { useTableContext } from "@/components/data-table/table-context";
import { DataTableFeatures } from "@/components/data-table/types";
import { cn } from "@/lib/utils";

/** The narrowest a column can be dragged to. */
const MIN_WIDTH = 48;

/** The columns' widths on screen, by id. One that's left out at this width (`meta.showFrom`) isn't in it. */
const widthsOnScreen = (row: HTMLElement) =>
  Object.fromEntries(
    [...row.querySelectorAll<HTMLElement>("th[data-column-id]")]
      .filter((cell) => cell.offsetWidth > 0)
      .map((cell) => [cell.dataset.columnId!, cell.offsetWidth]),
  );

interface Drag {
  cell: HTMLElement;
  x: number;
  width: number;
  direction: 1 | -1;
  /** The other columns' widths to keep, as they are on screen. */
  others: Record<string, number>;
  /** The width the table knows, from the first move on, and the one on screen. */
  known?: number;
  shown?: number;
}

interface ResizeHandleProps {
  column: Column<DataTableFeatures, RowData>;
  /** Its edge is being dragged now. */
  resizing: boolean;
  onResizingChange: (resizing: boolean) => void;
}

/**
 * A column's end edge, in its header: shown while the header is hovered (always on touch), dragged to make the column
 * wider or narrower, double-clicked to put it back to its own width.
 */
export function ResizeHandle({ column, resizing, onResizingChange }: ResizeHandleProps) {
  const { table } = useTableContext();
  const drag = useRef<Drag>(null);

  const start = (event: React.PointerEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    // Every move until the button is up comes here, wherever the pointer goes.
    event.currentTarget.setPointerCapture(event.pointerId);
    const cell = event.currentTarget.closest("th")!;
    const widths = widthsOnScreen(cell.closest("tr")!);
    const columns = table.getVisibleLeafColumns();

    // The other columns stay as they are on screen, so the edge follows the pointer: one that isn't at its own size
    // (the `grow` one) would give or take the difference instead. But the last always takes what's left, and a `grow`
    // one past this edge may, as the edge is still under the pointer.
    const others = columns.filter(
      (other, index) =>
        index < columns.length - 1 &&
        !(other.columnDef.meta?.grow && index > columns.findIndex(({ id }) => id === column.id)) &&
        other.id in widths &&
        widths[other.id] !== other.getSize(),
    );

    drag.current = {
      cell,
      x: event.clientX,
      width: widths[column.id],
      direction: getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1,
      others: Object.fromEntries(others.map(({ id }) => [id, widths[id]])),
    };
  };

  const move = (event: React.PointerEvent) => {
    const { current } = drag;
    if (!current) return;
    const { cell, x, width, direction, others, known, shown = width } = current;
    const next = Math.max(MIN_WIDTH, Math.round(width + (event.clientX - x) * direction));
    if (next === shown) return;
    current.shown = next;

    // The first move goes through the table's state, so a press with no drag (each half of a double click) changes
    // nothing. The rest go straight to the page: the state's every change would draw every row again.
    if (known === undefined) {
      current.known = next;
      flushSync(() => {
        table.setColumnSizing((sizes) => ({ ...others, ...sizes, [column.id]: next }));
        onResizingChange(true);
      });
    } else {
      cell.style.setProperty("--size", `${next}px`);
      cell.closest("table")!.style.setProperty("--dragged", `${next - known}px`);
    }
  };

  const end = () => {
    const { current } = drag;
    drag.current = null;
    if (current?.shown === undefined) return;
    const { cell, shown } = current;
    flushSync(() => {
      table.setColumnSizing((sizes) => ({ ...sizes, [column.id]: shown }));
      onResizingChange(false);
    });
    cell.closest("table")!.style.removeProperty("--dragged");
  };

  return (
    <div
      title={m.table_resize_column()}
      onPointerDown={start}
      onPointerMove={move}
      onLostPointerCapture={end}
      onDoubleClick={() => column.resetSize()}
      className={cn(
        "absolute inset-y-0 end-0 w-2 cursor-col-resize touch-none select-none",
        "after:absolute after:inset-y-2 after:end-0 after:w-px after:bg-foreground/30 after:opacity-0 group-hover/head:after:opacity-100 hover:after:bg-foreground pointer-coarse:after:opacity-100",
        resizing && "after:hidden",
      )}
    />
  );
}
