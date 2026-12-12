import { m } from "@/paraglide/messages.js";
import { ReactNode, useCallback, useRef, useState } from "react";
import { ButtonProps, Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { UnsavedChangesContext } from "@/components/form/form";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DialogButtonProps extends Omit<ButtonProps, "onClick" | "content"> {
  /** Visible trigger label. An icon-only trigger (no title/children) needs a `tooltip`. */
  title?: string;
  /** Shown on hover, and an icon-only trigger's `aria-label`. */
  tooltip?: string;
  icon?: LucideIcon;
  /** Dialog body; call `close` to close the dialog, e.g. after a successful submit. */
  content: (close: () => void) => ReactNode;
  onOpenChange?: (open: boolean) => void;
  dialogClassName?: string;
}

interface FormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Dialog body; call `close` to close the dialog, e.g. after a successful submit. */
  content: (close: () => void) => ReactNode;
  className?: string;
  /** Its trigger, a `DialogTrigger`, if it has one; without, `open` opens it (e.g. from a menu item). */
  children?: ReactNode;
}

/**
 * A dialog for a form, controlled; DialogButton is the usual way in. With a form inside (`form.Form`) that has unsaved
 * changes, closing it (Escape, a click outside, Cancel) asks first; `close` doesn't, as it follows a save.
 */
export function FormDialog({ open, onOpenChange, content, className, children }: FormDialogProps) {
  const [confirming, setConfirming] = useState(false);
  const unsaved = useRef(false);
  const setUnsaved = useCallback((value: boolean) => {
    unsaved.current = value;
  }, []);

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen && unsaved.current) setConfirming(true);
    else onOpenChange(newOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {children}

      <DialogContent className={cn("sm:max-w-fit sm:min-w-[512px]", className)}>
        <UnsavedChangesContext.Provider value={setUnsaved}>
          {content(() => onOpenChange(false))}
        </UnsavedChangesContext.Provider>

        {/* Inside the dialog, so it stacks on it as a nested dialog. */}
        <AlertDialog open={confirming} onOpenChange={setConfirming}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{m.discard_changes_title()}</AlertDialogTitle>
              <AlertDialogDescription>{m.discard_changes_description()}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{m.keep_editing()}</AlertDialogCancel>
              <Button
                variant="destructive"
                onClick={() => {
                  setConfirming(false);
                  onOpenChange(false);
                }}
              >
                {m.discard()}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DialogContent>
    </Dialog>
  );
}

/** A button that opens a FormDialog. */
export const DialogButton = ({
  title,
  tooltip,
  icon: Icon,
  content,
  onOpenChange,
  children,
  dialogClassName,
  ...buttonProps
}: DialogButtonProps) => {
  const [open, setOpen] = useState(false);

  const setOpenAndReport = (newOpen: boolean) => {
    setOpen(newOpen);
    onOpenChange?.(newOpen);
  };

  const button = <Button aria-label={!title && !children ? tooltip : undefined} {...buttonProps} />;
  const trigger = (
    <DialogTrigger render={tooltip ? <TooltipTrigger render={button} /> : button}>
      {Icon && <Icon />}
      {title}
      {children}
    </DialogTrigger>
  );

  return (
    <FormDialog open={open} onOpenChange={setOpenAndReport} content={content} className={dialogClassName}>
      {tooltip ? (
        <Tooltip>
          {trigger}
          <TooltipContent>{tooltip}</TooltipContent>
        </Tooltip>
      ) : (
        trigger
      )}
    </FormDialog>
  );
};
