import { m } from "@/paraglide/messages.js";
import {
  ColumnDef,
  ColumnFiltersState,
  ColumnSizingState,
  RowData,
  RowSelectionState,
  SortingState,
  useTable,
} from "@tanstack/react-table";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocalStorage } from "usehooks-ts";
import { RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import {
  BulkAction,
  DataTableFeatures,
  dataTableFeatures,
  DataTableQueryParams,
  FilterDef,
  TableQueryFnResponse,
  TableStat,
} from "@/components/data-table/types";
import { BulkBar, selectColumn } from "@/components/data-table/components/bulk-bar";
import { DataTableActions } from "@/components/data-table/components/data-table-actions";
import { DataTableViewOptions } from "@/components/data-table/components/data-table-view-options";
import {
  FilterBar,
  FilterBarProvider,
  FilterButton,
  PinnedFilters,
} from "@/components/data-table/components/filter-bar";
import { Pagination } from "@/components/data-table/components/pagination";
import { StatStrip } from "@/components/data-table/components/stat-strip";
import { TableContextMenu } from "@/components/data-table/components/table-context-menu";
import { TableView } from "@/components/data-table/components/table-view";
import { TableProvider } from "@/components/data-table/table-context";
import { useDataTableQueryState } from "@/components/data-table/use-data-table-query-state";
import { filtersArrayToObject, filtersObjectToArray, getInitialColumnVisibility } from "@/components/data-table/utils";

interface DataTableProps<TData extends RowData> {
  /**
   * Must be stable (module scope or `useMemo`): cells render as components, so new column definitions
   * on every render remount every cell and reset its state.
   */
  columns: ColumnDef<DataTableFeatures, TData>[];
  filters?: FilterDef[];
  /** The sort while the URL has none. */
  initialSort?: SortingState[0];
  title?: string;
  actions?: React.ReactNode[];
  queryKey: string;
  queryFn: (params: DataTableQueryParams) => TableQueryFnResponse<TData>;
  /** Totals from the response's `additional`, shown over the table (see StatStrip). */
  stats?: TableStat[];
  rowHeight?: number;
  /**
   * A row's key, e.g. its id. Given, rows can be picked (a checkbox column), and a bar acts on what's picked: Export,
   * and the `bulkActions`. Must be stable, as `columns`.
   */
  getRowId?: (row: TData) => string;
  /** What a row is called where picked ones are listed, e.g. its name. Its id by default. */
  getRowLabel?: (row: TData) => string;
  /** What can be done to the picked rows, e.g. delete them. The table reloads after each run. */
  bulkActions?: BulkAction<TData>[];
}

const NOTHING_PICKED: RowSelectionState = {};

// The URL's sort is a column id, with a leading "-" for descending.
const toSortParam = (sort?: SortingState[0]) => (sort ? (sort.desc ? `-${sort.id}` : sort.id) : undefined);
const fromSortParam = (sort: string): SortingState[0] =>
  sort.startsWith("-") ? { id: sort.slice(1), desc: true } : { id: sort, desc: false };

/**
 * Server-driven table: pagination, sorting and filters are sent to `queryFn`, and all three live in the URL.
 * Its route needs `validateSearch: dataTableSearchSchema`.
 */
export function DataTable<TData extends RowData>({
  columns,
  queryKey,
  initialSort,
  filters = [],
  title,
  actions = [],
  queryFn,
  stats,
  rowHeight = 44,
  getRowId,
  getRowLabel,
  bulkActions = [],
}: DataTableProps<TData>) {
  // Kept per table in this browser: which columns show, the widths they were dragged to, and the page size while the
  // URL has none.
  const [columnVisibility, setColumnVisibility] = useLocalStorage(`table:${queryKey}:columns`, () =>
    getInitialColumnVisibility(columns),
  );
  const [columnSizing, setColumnSizing] = useLocalStorage<ColumnSizingState>(`table:${queryKey}:widths`, {});
  const [pageSize, setPageSize] = useLocalStorage(`table:${queryKey}:page-size`, 10);

  const {
    page,
    sort,
    filters: urlFilters,
    setPage,
    setSort,
    setFilters,
  } = useDataTableQueryState({ defaultPageSize: pageSize });

  const sortParam = sort ?? toSortParam(initialSort);
  const sorting = useMemo<SortingState>(() => (sortParam ? [fromSortParam(sortParam)] : []), [sortParam]);

  const pagination = useMemo(() => ({ pageIndex: page.index - 1, pageSize: page.size }), [page.index, page.size]);

  const columnFilters = useMemo<ColumnFiltersState>(() => filtersObjectToArray(urlFilters), [urlFilters]);

  // A pick belongs to the rows it was made on: another page, sort or filter starts with nothing picked.
  const listKey = JSON.stringify([page, sortParam, columnFilters]);
  const [picked, setPicked] = useState({ listKey, rows: NOTHING_PICKED });
  const rowSelection = picked.listKey === listKey ? picked.rows : NOTHING_PICKED;

  const allColumns = useMemo(() => (getRowId ? [selectColumn<TData>(), ...columns] : columns), [columns, getRowId]);

  const { data, isPending, isError, isFetching, isPlaceholderData, refetch } = useQuery({
    queryKey: [queryKey, page, sortParam, columnFilters],
    queryFn: () =>
      queryFn({
        page: { index: page.index, size: page.size },
        sort: sortParam,
        filters: filtersArrayToObject(columnFilters),
      }),
    // Keep showing the current page while the next one loads.
    placeholderData: keepPreviousData,
  });

  const queryClient = useQueryClient();

  // The refresh icon turns while a load runs and, once it's done, finishes the turn it's on (stopping where it
  // started) rather than snapping back from wherever it was.
  const [turning, setTurning] = useState(false);
  const spinning = isFetching || turning;

  // Landed past the last page (e.g. its last row was deleted, or a stale URL): go back to the first page.
  const isPastLastPage = !isPlaceholderData && data?.items.length === 0 && page.index > 1;
  useEffect(() => {
    if (isPastLastPage) setPage({ index: 1 });
  }, [isPastLastPage, setPage]);

  const table = useTable({
    features: dataTableFeatures,
    data: data?.items || [],
    columns: allColumns,
    getRowId: getRowId && ((row) => getRowId(row)),
    enableRowSelection: !!getRowId,
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
    rowCount: data?.total || 0,
    enableSortingRemoval: false,
    state: {
      pagination,
      sorting,
      columnFilters,
      columnVisibility,
      columnSizing,
      rowSelection,
    },
    meta: { filters, id: queryKey },
    onPaginationChange: (updater) => {
      const next = typeof updater === "function" ? updater(pagination) : updater;
      if (next.pageSize !== pagination.pageSize) setPageSize(next.pageSize);
      setPage({ index: next.pageIndex + 1, size: next.pageSize });
    },
    onColumnVisibilityChange: setColumnVisibility,
    onColumnSizingChange: setColumnSizing,
    // From the latest pick, not this render's: two quick clicks would otherwise keep only the second.
    onRowSelectionChange: (updater) =>
      setPicked((prev) => {
        const rows = prev.listKey === listKey ? prev.rows : NOTHING_PICKED;
        return { listKey, rows: typeof updater === "function" ? updater(rows) : updater };
      }),
    onSortingChange: (updater) => {
      const next = typeof updater === "function" ? updater(sorting) : updater;
      setSort(toSortParam(next[0]));
    },
    onColumnFiltersChange: (updater) => {
      const next = typeof updater === "function" ? updater(columnFilters) : updater;
      setFilters(filtersArrayToObject(next));
    },
    defaultColumn: {
      enableSorting: false,
    },
  });

  const picking = table.getSelectedRowModel().rows.length > 0;
  const container = useRef<HTMLDivElement>(null);

  return (
    <TableProvider table={table}>
      <FilterBarProvider container={container}>
        {/* Fills the height it's given: the rows take what the title, tools and footer leave, and scroll in it. */}
        <div ref={container} className="flex min-h-0 flex-1 flex-col">
          <DataTableActions
            title={title}
            search={<PinnedFilters />}
            tools={
              <>
                {filters.length > 0 && <FilterButton />}
                <DataTableViewOptions />

                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        onClick={() => refetch({ cancelRefetch: false })}
                        size="icon-sm"
                        variant="outline"
                        aria-label={m.table_refresh()}
                      />
                    }
                  >
                    <RefreshCcw
                      className={cn(spinning && "animate-spin")}
                      onAnimationStart={() => setTurning(true)}
                      onAnimationIteration={() => {
                        if (!isFetching) setTurning(false);
                      }}
                    />
                  </TooltipTrigger>
                  <TooltipContent>{m.table_refresh()}</TooltipContent>
                </Tooltip>
              </>
            }
          >
            {actions}
          </DataTableActions>

          {filters.length > 0 && <FilterBar />}

          {stats && <StatStrip stats={stats} values={data?.additional} loading={isPending} />}

          {/* Skeletons only on first load; later fetches dim the rows that are already there. */}
          <TableContextMenu
            onRefresh={() => refetch({ cancelRefetch: false })}
            aria-busy={isFetching}
            className={cn("flex min-h-0 flex-1 flex-col transition-opacity", isFetching && !isPending && "opacity-60")}
          >
            <TableView
              rowHeight={rowHeight}
              isLoading={isPending}
              empty={
                // A failed load isn't an empty table; no rows under filters isn't either.
                isError ? (
                  <>
                    {m.table_load_error()}
                    <Button variant="outline" size="sm" onClick={() => refetch()}>
                      {m.try_again()}
                    </Button>
                  </>
                ) : columnFilters.length > 0 ? (
                  <>
                    {m.table_no_matches()}
                    <Button variant="outline" size="sm" onClick={() => table.resetColumnFilters(true)}>
                      {m.table_reset_filters()}
                    </Button>
                  </>
                ) : (
                  m.table_empty()
                )
              }
            />
          </TableContextMenu>

          {/*
            Under the rows; on a phone, where the page scrolls, pinned to the screen's bottom while they run past it. While rows are picked it holds what to do with them,
            in place of the pages (another page would drop the pick anyway): one fixed height, so nothing moves.
          */}
          {/* `overflow-clip`: the bulk bar waits just below its spot (it rises 8px into it), and mustn't make the page scroll. */}
          <div className="sticky bottom-0 flex h-14 items-center overflow-clip border-t bg-background">
            <div
              inert={picking}
              className={cn(
                "flex w-full transition-[opacity,visibility] duration-150",
                picking && "invisible opacity-0",
              )}
            >
              <Pagination />
            </div>
            {getRowId && (
              <BulkBar
                name={queryKey}
                actions={bulkActions}
                labelOf={getRowLabel}
                onRan={() => queryClient.invalidateQueries({ queryKey: [queryKey] })}
              />
            )}
          </div>
        </div>
      </FilterBarProvider>
    </TableProvider>
  );
}
