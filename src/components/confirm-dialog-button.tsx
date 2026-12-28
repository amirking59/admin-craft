import { m } from "@/paraglide/messages.js";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button, ButtonProps } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CopyButton } from "@/components/copy-button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { AlertTriangle, LucideIcon } from "lucide-react";
import { ReactNode, useState } from "react";

interface ConfirmOptions {
  /** Runs on confirm. Return a promise (e.g. `mutation.mutateAsync(...)`): the dialog closes when it resolves
   * and stays open, ready to retry, when it rejects. */
  onOk: () => unknown;
  okTitle?: string;
  okVariant?: "default" | "destructive" | "success";
  cancelTitle?: string;
  titleDialog?: string;
  descriptionDialog?: string | ReactNode;
  iconDialog?: LucideIcon;
  // When set, the user must type this exact text into an input before the OK button enables.
  confirmText?: string;
  confirmTextLabel?: string;
}

interface ConfirmDialogProps extends ConfirmOptions {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Shows the OK button busy, as while `onOk` runs. */
  loading?: boolean;
  /** Its trigger, an `AlertDialogTrigger`, if it has one; without, `open` opens it (e.g. from a menu item). */
  children?: ReactNode;
}

/** "Are you sure?", then OK or Cancel. Controlled; ConfirmDialogButton is the usual way in. */
export function ConfirmDialog({
  open,
  onOpenChange,
  onOk,
  okTitle,
  okVariant = "default",
  cancelTitle,
  descriptionDialog,
  iconDialog: DialogIcon = AlertTriangle,
  titleDialog,
  loading,
  confirmText,
  confirmTextLabel,
  children,
}: ConfirmDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [typed, setTyped] = useState("");

  const busy = isLoading || !!loading;
  const typingGateOk = !confirmText || typed === confirmText;
  // The message's {x} is the text to type; splitting around a marker lets it be highlighted in any language.
  const [typeBefore, typeAfter] = m.type_x_to_confirm({ x: "\u0000" }).split("\u0000");

  // Cleared on the way out, so it opens empty however it's opened.
  const handleOpenChange = (next: boolean) => {
    if (!next) setTyped("");
    onOpenChange(next);
  };

  const handleConfirm = async () => {
    if (!typingGateOk || busy) return;

    setIsLoading(true);
    try {
      await onOk();
      handleOpenChange(false);
    } catch (error) {
      // The failing call reports its own error (e.g. the API client's toast); keep the dialog open for a retry.
      console.error("Confirm action failed:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AlertDialog onOpenChange={handleOpenChange} open={open}>
      {children}
      <AlertDialogContent initialFocus={confirmText ? "#confirm-dialog-typing-gate" : undefined}>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <DialogIcon className={cn("size-5", okVariant === "destructive" ? "text-destructive" : "text-amber-500")} />
            {titleDialog || m.are_you_sure()}
          </AlertDialogTitle>
          <AlertDialogDescription>{descriptionDialog || m.this_action_cannot_be_undone()}</AlertDialogDescription>
        </AlertDialogHeader>
        {confirmText && (
          <Field>
            <div className="flex items-start gap-1">
              <FieldLabel htmlFor="confirm-dialog-typing-gate" className="min-w-0 shrink leading-6 wrap-anywhere">
                {confirmTextLabel || (
                  <span>
                    {typeBefore}
                    <span className="font-mono font-semibold text-destructive">{confirmText}</span>
                    {typeAfter}
                  </span>
                )}
              </FieldLabel>
              <CopyButton value={confirmText} />
            </div>
            <Input
              id="confirm-dialog-typing-gate"
              autoComplete="off"
              value={typed}
              placeholder={confirmText}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleConfirm();
                }
              }}
              className="font-mono"
            />
          </Field>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>{cancelTitle || m.cancel()}</AlertDialogCancel>
          <Button
            aria-keyshortcuts="Control+Enter Meta+Enter"
            autoFocus={!confirmText}
            onClick={handleConfirm}
            variant={okVariant}
            loading={busy}
            disabled={!typingGateOk}
          >
            {okTitle || m.confirm()}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

interface ConfirmDialogButtonProps extends Omit<ButtonProps, "onClick" | "form">, ConfirmOptions {
  /** Visible trigger label. An icon-only trigger (no title/children) needs a `tooltip`. */
  title?: string;
  /** Shown on hover, and an icon-only trigger's `aria-label`. */
  tooltip?: string;
  icon?: LucideIcon;
}

export const ConfirmDialogButton = ({
  onOk,
  okTitle,
  okVariant,
  cancelTitle,
  title,
  tooltip,
  descriptionDialog,
  icon: Icon,
  iconDialog,
  titleDialog,
  loading,
  children,
  confirmText,
  confirmTextLabel,
  ...buttonProps
}: ConfirmDialogButtonProps) => {
  const [isOpen, setIsOpen] = useState(false);

  const button = <Button aria-label={!title && !children ? tooltip : undefined} {...buttonProps} />;
  const trigger = (
    <AlertDialogTrigger render={tooltip ? <TooltipTrigger render={button} /> : button}>
      {Icon && <Icon />}
      {title}
      {children}
    </AlertDialogTrigger>
  );

  return (
    <ConfirmDialog
      open={isOpen}
      onOpenChange={setIsOpen}
      onOk={onOk}
      okTitle={okTitle}
      okVariant={okVariant}
      cancelTitle={cancelTitle}
      titleDialog={titleDialog}
      descriptionDialog={descriptionDialog}
      iconDialog={iconDialog}
      loading={loading}
      confirmText={confirmText}
      confirmTextLabel={confirmTextLabel}
    >
      {tooltip ? (
        <Tooltip>
          {trigger}
          <TooltipContent>{tooltip}</TooltipContent>
        </Tooltip>
      ) : (
        trigger
      )}
    </ConfirmDialog>
  );
};
