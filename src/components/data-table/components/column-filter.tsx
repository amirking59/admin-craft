import { m } from "@/paraglide/messages.js";
import { ChevronDown, FilterX, X } from "lucide-react";
import { FilterField, formatFilterValue, useFilterBar } from "@/components/data-table/components/filter-bar";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

/**
 * The box under a column's name for the filter that names it (`FilterDef.column`), so a list is narrowed where its
 * values are read: text is typed right in it, anything else opens the editor its chip would. Nothing for a column with
 * no filter.
 */
export function ColumnFilter({ columnId }: { columnId: string }) {
  const { inColumn, applied, optionsOf, remove, liveField } = useFilterBar();
  const filter = inColumn.get(columnId);
  if (!filter) return null;

  // As small as the buttons beside it.
  if (filter.type === "text")
    return (
      <div className="font-normal **:data-[slot=input-group]:h-6 **:data-[slot=input-group-control]:px-2 **:data-[slot=input-group-control]:text-xs">
        {liveField(filter)}
      </div>
    );

  const value = applied[filter.name];
  const label = filter.label();

  return (
    <div className="flex items-center gap-0.5">
      <FilterField
        filter={filter}
        trigger={
          <Button
            variant="outline"
            size="xs"
            aria-label={label}
            className="min-w-0 flex-1 justify-between font-normal"
          />
        }
      >
        {value ? (
          <span className="truncate-auto font-medium">{formatFilterValue(filter, value, optionsOf(filter))}</span>
        ) : (
          <>
            <span className="truncate text-muted-foreground">{m.table_filter_search()}</span>
            <ChevronDown className="text-muted-foreground" />
          </>
        )}
      </FilterField>

      {value && (
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={m.remove_x({ x: label })}
          className="text-muted-foreground"
          onClick={() => remove(filter.name)}
        >
          <X />
        </Button>
      )}
    </div>
  );
}

/** Clears every filter, in the last column's place in the filters' row, while any of the row's is set. */
export function ResetColumnFilters() {
  const { table, inColumn, applied } = useFilterBar();
  if (![...inColumn.values()].some((filter) => filter.name in applied)) return null;

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={m.table_reset_filters()}
            className="ms-auto flex text-muted-foreground"
            onClick={() => table.resetColumnFilters(true)}
          />
        }
      >
        <FilterX />
      </TooltipTrigger>
      <TooltipContent>{m.table_reset_filters()}</TooltipContent>
    </Tooltip>
  );
}
