"use client";

import * as React from "react";
import * as DialogPrimitive from "@ui-sdk/react/dialog";
import { cn } from "cn";

import { Button } from "@/components/ui/button";
import { XIcon } from "lucide-react";

function Dialog({ ...props }: React.ComponentProps<typeof DialogPrimitive.Dialog>) {
  return <DialogPrimitive.Dialog {...props} />;
}

function DialogTrigger({ ...props }: React.ComponentProps<typeof DialogPrimitive.DialogTrigger>) {
  return <DialogPrimitive.DialogTrigger {...props} />;
}

function DialogClose({ ...props }: React.ComponentProps<typeof DialogPrimitive.DialogClose>) {
  return <DialogPrimitive.DialogClose {...props} />;
}

function DialogOverlay({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.DialogBackdrop>) {
  return (
    <DialogPrimitive.DialogBackdrop
      className={cn(
        "fixed inset-0 bg-black/50 duration-100 ease-out data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 data-closed:fill-mode-forwards",
        className,
      )}
      {...props}
    />
  );
}

function DialogContent({
  className,
  overlayClassName,
  children,
  showCloseButton = true,
  onScroll,
  ...props
}: Omit<React.ComponentProps<typeof DialogPrimitive.DialogContent>, "children"> & {
  overlayClassName?: string;
  children?: React.ReactNode;
  showCloseButton?: boolean;
}) {
  return (
    <>
      <DialogOverlay className={overlayClassName} />
      {/* A dialog is at most as tall as the window: its body scrolls, between a header and a footer that stay in view.
          In a grid, `m-auto` centers it. It sets its own text styles, or one opened from a table's cell takes the
          cell's (`whitespace-nowrap`), as it's inside it on the page. */}
      <DialogPrimitive.DialogViewport className="fixed inset-0 grid overflow-y-auto overscroll-contain py-4">
        <DialogPrimitive.DialogContent
          className={cn(
            "group/dialog-content relative m-auto flex max-h-[calc(100dvh-2rem)] w-full max-w-[calc(100%-2rem)] scroll-py-18 flex-col gap-6 overflow-y-auto overscroll-contain rounded-xl bg-popover p-6 text-start text-sm font-normal whitespace-normal text-popover-foreground ring-1 ring-foreground/10 duration-100 ease-out outline-none sm:max-w-md data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:fill-mode-forwards data-closed:zoom-out-95",
            className,
          )}
          onScroll={(event) => {
            // The header draws its hairline once something has scrolled under it.
            event.currentTarget.toggleAttribute("data-scrolled", event.currentTarget.scrollTop > 0);
            onScroll?.(event);
          }}
          {...props}
        >
          {children}
          {showCloseButton && (
            // Takes no room, and stays in the corner with the header. Last, so it isn't what opens focused.
            <div
              data-slot="dialog-corner"
              className="absolute inset-x-0 top-0 z-20 order-first h-0 group-has-data-[slot=dialog-header]/dialog-content:sticky group-has-data-[slot=dialog-header]/dialog-content:-top-6 group-has-data-[slot=dialog-header]/dialog-content:-mx-6 group-has-data-[slot=dialog-header]/dialog-content:-mt-6"
            >
              <DialogPrimitive.DialogClose
                render={<Button variant="ghost" className="absolute end-4 top-4" size="icon-sm" />}
              >
                <XIcon />
                <span className="sr-only">Close</span>
              </DialogPrimitive.DialogClose>
            </div>
          )}
        </DialogPrimitive.DialogContent>
      </DialogPrimitive.DialogViewport>
    </>
  );
}

/** The title and description. First in the dialog: it stays at the top while the body scrolls under it. */
function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn(
        // The negative insets are the dialog's padding, which a sticky box would keep clear of.
        "sticky -top-6 z-10 -mx-6 -mt-6 -mb-3 flex flex-col gap-2 border-b border-transparent bg-popover px-6 pt-6 pb-3 group-has-[>[data-slot=dialog-corner]]/dialog-content:pe-14 in-data-scrolled:border-border",
        className,
      )}
      {...props}
    />
  );
}

/**
 * The actions, on a strip across the dialog's foot under a hairline, as the table ends in its footer. Last in the
 * dialog: it stays at the bottom while the body scrolls under it.
 */
function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean;
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "sticky -bottom-6 z-10 -mx-6 mt-2 -mb-6 flex flex-col-reverse gap-2 border-t bg-popover px-6 py-4 sm:flex-row sm:justify-end",
        className,
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.DialogClose render={<Button variant="outline" />}>Close</DialogPrimitive.DialogClose>
      )}
    </div>
  );
}

function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.DialogTitle>) {
  return (
    <DialogPrimitive.DialogTitle
      className={cn("font-heading text-base leading-none font-semibold", className)}
      {...props}
    />
  );
}

function DialogDescription({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.DialogDescription>) {
  return (
    <DialogPrimitive.DialogDescription
      className={cn(
        "text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className,
      )}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogTitle,
  DialogTrigger,
};
