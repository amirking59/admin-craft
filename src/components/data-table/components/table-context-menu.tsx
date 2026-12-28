import { m } from "@/paraglide/messages.js";
import { useState } from "react";
import { MenuContextTrigger } from "@ui-sdk/react/menu";
import { Copy, FilterX, RefreshCcw } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { RowAction, RowActionItems, rowActionsIn } from "@/components/data-table/components/row-actions";
import { useTableContext } from "@/components/data-table/table-context";

/** Where the browser's own menu is the useful one: paste, open in a new tab. */
const BROWSER_MENU = "input, textarea, [contenteditable=true], a[href]";

const copy = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(m.copied());
  } catch {
    // Not allowed, or not a secure page.
    toast.error(m.copy_failed());
  }
};

interface TableContextMenuProps extends React.ComponentProps<"div"> {
  onRefresh: () => void;
}

/**
 * The table's own menu on a right-click (or a long press, or Shift+F10): what the row's ⋯ offers, copy the cell's value
 * (as an export writes it), clear the filters, refresh. In a text box or on a link, the browser's own menu stays.
 */
export function TableContextMenu({ onRefresh, ...props }: TableContextMenuProps) {
  const { table } = useTableContext();
  // What's under the pointer.
  const [actions, setActions] = useState<RowAction[]>([]);
  const [value, setValue] = useState("");

  const read = (element: HTMLElement) => {
    const row = element.closest<HTMLElement>("tr[data-row-id]");
    const column = table.getColumn(element.closest<HTMLElement>("td[data-column-id]")?.dataset.columnId ?? "");
    const held = row && column?.accessorFn ? table.getRow(row.dataset.rowId!).getValue(column.id) : undefined;
    setActions(row ? rowActionsIn(row) : []);
    setValue(typeof held === "object" ? "" : String(held ?? ""));
  };

  return (
    <DropdownMenu>
      <MenuContextTrigger
        {...props}
        onContextMenuCapture={(event) => {
          const element = event.target as HTMLElement;
          const area = event.currentTarget;
          // Something a cell opened over the table (its edit form, a filter's list) isn't the table, though it's in it.
          const popup = element.closest("[popover]");
          const outside = !area.contains(element) || (popup && area.contains(popup));
          if (outside || element.closest(BROWSER_MENU)) event.stopPropagation();
          else read(element);
        }}
      />
      <DropdownMenuContent className="w-auto max-w-72 min-w-48">
        {actions.length > 0 && (
          <>
            <RowActionItems actions={actions} />
            <DropdownMenuSeparator />
          </>
        )}
        {value && (
          <DropdownMenuItem onSelect={() => copy(value)}>
            <Copy />
            <span className="truncate-auto">{m.copy_x({ x: value })}</span>
          </DropdownMenuItem>
        )}
        {table.state.columnFilters.length > 0 && (
          <DropdownMenuItem onSelect={() => table.resetColumnFilters(true)}>
            <FilterX />
            {m.table_reset_filters()}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={onRefresh}>
          <RefreshCcw />
          {m.table_refresh()}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
