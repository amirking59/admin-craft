import { useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import { bindPersistentLayer } from "@ui-sdk/core";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react";

/**
 * Keeps the toasts over everything. Dialogs open in the browser's top layer (as `popover`s), which no z-index reaches,
 * so a toast from a dialog's action would sit under its backdrop. The toasts' section joins the top layer too, as a
 * persistent layer: raised again each time a dialog or menu opens, and a press on a toast isn't one outside the dialog.
 */
function useToastsOnTop() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = ref.current;
    if (!section || !("showPopover" in section)) return;

    section.setAttribute("popover", "manual");
    // A popover's own box would cover the page: none of it, only the toasts' list (fixed, at its corner) shows.
    Object.assign(section.style, {
      inset: "auto",
      margin: "0",
      padding: "0",
      border: "0",
      background: "transparent",
      overflow: "visible",
      width: "0",
      height: "0",
    });
    section.showPopover();
    const release = bindPersistentLayer(section);

    return () => {
      release();
      section.hidePopover();
    };
  }, []);

  return ref;
}

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();
  const ref = useToastsOnTop();

  return (
    <Sonner
      ref={ref}
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
