import { FilterDef } from "@/components/data-table/types";
import "@tanstack/react-table";
import { CellContext, CellData, RowData, TableFeatures } from "@tanstack/react-table";
import React from "react";

declare module "@tanstack/react-table" {
  interface ColumnMeta<
    in out TFeatures extends TableFeatures,
    in out TData extends RowData,
    TValue extends CellData = CellData,
  > {
    label?: string;
    tooltip?: string | ((context: CellContext<TFeatures, TData, TValue>) => React.ReactNode);
    initialHidden?: boolean;
    /** A column of numbers, money or percentages: its header, cells and loading skeleton line up on the end. */
    align?: "end";
    /**
     * Left out while the table is narrower than this (its own width, so an open sidebar counts): `sm` 28rem, `md` 42rem,
     * `lg` 56rem. As Linear drops a row's lesser properties, so a phone keeps one line per row, not a sideways scroll.
     */
    showFrom?: "sm" | "md" | "lg";
    /** The column that takes the room left over, and gives it up first: its text cuts short with "…" (a name, a title). */
    grow?: boolean;
  }

  // v9 table state only holds registered feature slices, so the filter definitions ride on meta.
  interface TableMeta<in out TFeatures extends TableFeatures, in out TData extends RowData> {
    filters?: FilterDef[];
    /** The table's name for what it keeps in this browser (e.g. its saved views): DataTable's `queryKey`. */
    id?: string;
  }
}
