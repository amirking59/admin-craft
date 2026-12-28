import { useEffect } from "react";

const DIALOG = "[role=dialog], [role=alertdialog]";
/** A confirm dialog's OK: its last button that isn't Cancel. */
const OK = ["default", "destructive", "success"].map((variant) => `button[data-variant=${variant}]:enabled`).join(", ");

const last = <T extends Element>(elements: NodeListOf<T>): T | undefined => elements[elements.length - 1];

function onKeyDown(event: KeyboardEvent) {
  if (event.key !== "Enter" || !(event.ctrlKey || event.metaKey)) return;
  if (event.repeat || event.isComposing || event.defaultPrevented) return;

  const focused = document.activeElement;
  // The dialog focus is in; with focus nowhere, the one on top.
  const dialog = focused?.closest(DIALOG) ?? last(document.querySelectorAll(DIALOG));
  // A dialog opened from a form is inside it on the page, but isn't part of it.
  const around = focused?.closest("form");
  const form = around && !(dialog && around.contains(dialog)) ? around : dialog?.querySelector("form");

  if (form) {
    const submit = form.querySelector<HTMLButtonElement>("button[type=submit]");
    if (!submit || submit.disabled) return;
    event.preventDefault();
    form.requestSubmit(submit);
  } else if (dialog?.matches("[role=alertdialog]")) {
    const ok = last(dialog.querySelectorAll<HTMLButtonElement>(OK));
    if (!ok) return;
    event.preventDefault();
    ok.click();
  }
}

/**
 * Ctrl+Enter (⌘+Enter on a Mac) submits the form focus is in, from a textarea too, where Enter is a new line, or presses
 * a confirm dialog's OK. For the whole app: mounted once, in the root route.
 */
export function useSubmitShortcut() {
  useEffect(() => {
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);
}
