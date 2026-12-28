import { m } from "@/paraglide/messages.js";
import { useState } from "react";
import { Edit, LucideIcon, MoreHorizontal, Trash2 } from "lucide-react";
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

export interface RowAction {
  label: string;
  icon: LucideIcon;
  destructive?: boolean;
  run: () => void;
}

// Each row's actions, by the element its ⋯ sits in, for the table's right-click menu to offer the same ones.
const actionsOf = new WeakMap<Element, RowAction[]>();

/** What the ⋯ menu in `row` offers; nothing for a row without one. */
export const rowActionsIn = (row: Element) => {
  const element = row.querySelector("[data-slot=row-actions]");
  return (element && actionsOf.get(element)) ?? [];
};

/** A row's actions as a menu's items: the ⋯ menu's, and the right-click menu's. */
export const RowActionItems = ({ actions }: { actions: RowAction[] }) =>
  actions.map(({ label, icon: Icon, destructive, run }) => (
    <DropdownMenuItem key={label} variant={destructive ? "destructive" : "default"} onSelect={run}>
      <Icon />
      {label}
    </DropdownMenuItem>
  ));

interface RowActionsProps {
  /** What a row is, for the labels ("Edit Order", "Delete Order"): a message, e.g. `m.orders_order()`. */
  item: string;
  /** The edit form, in a dialog; `close` closes it. */
  edit: (close: () => void) => React.ReactNode;
  /** Runs once delete is confirmed: return the mutation's promise, so a failure keeps the dialog open. */
  onDelete: () => unknown;
}

/**
 * A row's last cell: a ⋯ menu with Edit and Delete, as Linear's and Vercel's rows end. One button at every width, so
 * the column's width never changes. Shown while its row is hovered or holds focus, or its menu is open, and always where
 * there's no hover (touch). A right-click anywhere on the row offers the same (see TableContextMenu).
 */
export function RowActions({ item, edit, onDelete }: RowActionsProps) {
  // The menu closes as an item is picked, so its dialogs live out here, opened by state.
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const actions: RowAction[] = [
    { label: m.update_item({ item }), icon: Edit, run: () => setEditing(true) },
    { label: m.delete_item({ item }), icon: Trash2, destructive: true, run: () => setConfirming(true) },
  ];

  return (
    <div
      data-slot="row-actions"
      ref={(element) => {
        if (element) actionsOf.set(element, actions);
      }}
      className="flex items-center justify-end opacity-0 transition-opacity group-hover/row:opacity-100 focus-within:opacity-100 has-aria-expanded:opacity-100 pointer-coarse:opacity-100"
    >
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
            <RowActionItems actions={actions} />
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <FormDialog open={editing} onOpenChange={setEditing} content={edit} />
      <ConfirmDialog open={confirming} onOpenChange={setConfirming} okVariant="destructive" onOk={onDelete} />
    </div>
  );
}
