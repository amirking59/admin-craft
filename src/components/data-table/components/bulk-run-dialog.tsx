import { m } from "@/paraglide/messages.js";
import { useRef, useState } from "react";
import { Check, LoaderCircle, X } from "lucide-react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { BulkAction } from "@/components/data-table/types";
import { errorReason } from "@/configs/api";
import { cn, formatNumber } from "@/lib/utils";

/** How many rows run at the same time. */
const AT_ONCE = 3;

/** How a row fared; one with no result hasn't run. */
type Result = { state: "running" | "done" } | { state: "failed"; reason: string };

interface BulkRunDialogProps<TData> {
  action: BulkAction<TData>;
  /** The rows it's for, as they were when it was opened: the table reloads under it. */
  rows: { id: string; label: string; original: TData }[];
  open: boolean;
  /** `ran`: some rows have run, rather than it being cancelled before it started. */
  onClose: (ran: boolean) => void;
  onCloseComplete: () => void;
  /** After each run, whatever came of it. */
  onRan: () => unknown;
}

/**
 * A bulk action over the picked rows: which ones, "Confirm", then each row's result as it comes, with why for one that
 * failed. "Stop" lets the running ones finish and leaves the rest; "Try again" runs whatever isn't done.
 */
export function BulkRunDialog<TData>({
  action,
  rows,
  open,
  onClose,
  onCloseComplete,
  onRan,
}: BulkRunDialogProps<TData>) {
  const [results, setResults] = useState<Record<string, Result>>({});
  const [running, setRunning] = useState(false);
  const stopped = useRef(false);
  // Cancel, then Stop, then Close: one button all along, so it can hold focus through a run ("Confirm" can't).
  const wayOut = useRef<HTMLButtonElement>(null);

  const ran = Object.keys(results).length > 0;
  const count = (state: Result["state"]) => Object.values(results).filter((result) => result.state === state).length;
  const done = count("done");
  const failed = count("failed");
  const left = rows.length - done - failed;

  const run = async () => {
    const queue = rows.filter(({ id }) => results[id]?.state !== "done");
    const report = (id: string, result: Result) => setResults((current) => ({ ...current, [id]: result }));
    // Those that failed wait for their turn again.
    setResults((current) => Object.fromEntries(Object.entries(current).filter(([, { state }]) => state === "done")));
    stopped.current = false;
    setRunning(true);
    wayOut.current?.focus();

    const worker = async () => {
      while (queue.length > 0 && !stopped.current) {
        const { id, original } = queue.shift()!;
        report(id, { state: "running" });
        try {
          await action.run(original);
          report(id, { state: "done" });
        } catch (error) {
          report(id, { state: "failed", reason: errorReason(error) });
        }
      }
    };
    await Promise.all(Array.from({ length: AT_ONCE }, worker));

    setRunning(false);
    onRan();
  };

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => !next && !running && onClose(ran)}
      onOpenChangeComplete={(next) => !next && onCloseComplete()}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <action.icon className={cn("size-5", action.destructive && "text-destructive")} />
            {action.label()}
          </AlertDialogTitle>
          <AlertDialogDescription aria-live="polite" className="flex flex-wrap gap-x-3 tabular-nums">
            {ran ? (
              <>
                <span>{m.table_x_done({ count: formatNumber(done) })}</span>
                {failed > 0 && (
                  <span className="text-destructive">{m.table_x_failed({ count: formatNumber(failed) })}</span>
                )}
                {left > 0 && <span>{m.table_x_left({ count: formatNumber(left) })}</span>}
              </>
            ) : (
              <>
                {m.table_x_selected({ count: formatNumber(rows.length) })}
                {action.destructive && <span>{m.this_action_cannot_be_undone()}</span>}
              </>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <ul className="max-h-64 divide-y overflow-y-auto rounded-md border text-sm">
          {rows.map(({ id, label }) => {
            const result = results[id];
            return (
              <li key={id} className="px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className="min-w-0 grow truncate-auto">{label}</span>
                  {result?.state === "running" && (
                    <LoaderCircle className="size-4 animate-spin text-muted-foreground" />
                  )}
                  {result?.state === "done" && <Check className="size-4 text-emerald-500" />}
                  {result?.state === "failed" && <X className="size-4 text-destructive" />}
                </div>
                {result?.state === "failed" && <p className="text-xs text-destructive">{result.reason}</p>}
              </li>
            );
          })}
        </ul>

        <AlertDialogFooter>
          <Button
            ref={wayOut}
            variant="outline"
            onClick={() => {
              if (running) stopped.current = true;
              else onClose(ran);
            }}
          >
            {running ? m.table_stop() : ran ? m.close() : m.cancel()}
          </Button>
          {(running || !ran || done < rows.length) && (
            <Button variant={action.destructive ? "destructive" : "default"} loading={running} onClick={run}>
              {ran && !running ? m.try_again() : m.confirm()}
            </Button>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
