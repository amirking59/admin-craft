import { m } from "@/paraglide/messages.js";
import { useTableContext } from "@/components/data-table/table-context";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatNumber } from "@/lib/utils";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

/** Under the rows: which of them these are ("11–20 of 208"), then rows per page and previous / next. */
export function Pagination() {
  const { table } = useTableContext();
  const { pageIndex, pageSize } = table.state.pagination;
  const total = table.getRowCount();

  return (
    <div className="flex w-full items-center justify-between gap-4 text-sm text-muted-foreground">
      <span className="tabular-nums">
        {total > 0 &&
          m.table_range_of_total({
            from: formatNumber(pageIndex * pageSize + 1),
            to: formatNumber(Math.min(total, (pageIndex + 1) * pageSize)),
            total: formatNumber(total),
          })}
      </span>
      <div className="flex items-center gap-1">
        <Label htmlFor="rows-per-page" className="hidden pe-1 font-normal text-muted-foreground lg:block">
          {m.table_rows_per_page()}
        </Label>
        <Select value={`${pageSize}`} onValueChange={(value) => table.setPageSize(Number(value))}>
          <SelectTrigger size="sm" className="me-2 w-18" id="rows-per-page">
            <SelectValue placeholder={`${pageSize}`} />
          </SelectTrigger>
          <SelectContent side="top">
            <SelectGroup>
              {[10, 20, 40, 60, 80, 100].map((size) => (
                <SelectItem key={size} value={`${size}`}>
                  {size}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={m.table_previous_page()}
          onClick={() => table.previousPage()}
          disabled={!table.getCanPreviousPage()}
        >
          <ChevronLeftIcon className="rtl:rotate-180" />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={m.table_next_page()}
          onClick={() => table.nextPage()}
          disabled={!table.getCanNextPage()}
        >
          <ChevronRightIcon className="rtl:rotate-180" />
        </Button>
      </div>
    </div>
  );
}
