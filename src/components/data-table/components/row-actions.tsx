import { m } from "@/paraglide/messages.js";
import { useState } from "react";
import { Edit, MoreHorizontal, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog-button";
import { FormDialog } from "@/components/dialog-button";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface RowActionsProps {
  /** What a row is, for the labels ("Edit Order", "Delete Order"): a message, e.g. `m.orders_order()`. */
  item: string;
  /** The edit form, in a dialog; `close` closes it. */
  edit: (close: () => void) => React.ReactNode;
  /** Runs once delete is confirmed: return the mutation's promise, so a failure keeps the dialog open. */
  onDelete: () => unknown;
}

/**
 * A row's last cell: a ⋯ menu with Edit and Delete, as Vercel's rows end. On a wide table, an edit button before it too,
 * for one click. Shown while its row is hovered or holds focus, or its menu is open, and always where there's no hover
 * (touch).
 */
export function RowActions({ item, edit, onDelete }: RowActionsProps) {
  // The menu closes as an item is picked, so its dialogs live out here, opened by state.
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const editLabel = m.update_item({ item });

  return (
    <div className="flex items-center justify-end gap-0.5 opacity-0 transition-opacity group-hover/row:opacity-100 focus-within:opacity-100 has-aria-expanded:opacity-100 pointer-coarse:opacity-100">
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              size="icon-sm"
              variant="ghost"
              className="text-muted-foreground @max-2xl:hidden"
              aria-label={editLabel}
              onClick={() => setEditing(true)}
            />
          }
        >
          <Edit />
        </TooltipTrigger>
        <TooltipContent>{editLabel}</TooltipContent>
      </Tooltip>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button size="icon-sm" variant="ghost" className="text-muted-foreground" aria-label={m.table_actions()} />
          }
        >
          <MoreHorizontal />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-auto">
          <DropdownMenuGroup>
            <DropdownMenuItem onSelect={() => setEditing(true)}>
              <Edit />
              {editLabel}
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onSelect={() => setConfirming(true)}>
              <Trash2 />
              {m.delete_item({ item })}
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <FormDialog open={editing} onOpenChange={setEditing} content={edit} />
      <ConfirmDialog open={confirming} onOpenChange={setConfirming} okVariant="destructive" onOk={onDelete} />
    </div>
  );
}
