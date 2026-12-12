import { m } from "@/paraglide/messages.js";
import { Badge } from "@/components/ui/badge";
import { convertCase } from "@/lib/utils";

/** What a status means, as the colour of its dot. */
const DOTS = {
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  destructive: "bg-destructive",
  secondary: "bg-muted-foreground",
};

/**
 * Every status the panel shows, by its word, so a state reads the same on every table. The tone is what it means: done
 * or live `success`, waiting on someone `warning`, broken `destructive`, over or switched off `secondary`.
 */
const STATUSES: Record<string, { tone: keyof typeof DOTS; label: () => string }> = {
  in_stock: { tone: "success", label: m.status_in_stock },
  low_stock: { tone: "warning", label: m.status_low_stock },
  out_of_stock: { tone: "destructive", label: m.status_out_of_stock },
};

/**
 * A status as a quiet outlined badge with a coloured dot, as Linear marks state: the colour says it at a glance, and the
 * word says it without the colour.
 */
export function StatusBadge({ status }: { status: string }) {
  // ponytail: an unknown status still renders, grey and untranslated; add it to STATUSES to colour and name it.
  const known = STATUSES[status];

  return (
    <Badge variant="outline" className="gap-1.5 text-muted-foreground">
      <span aria-hidden className={`size-1.5 rounded-full ${DOTS[known?.tone ?? "secondary"]}`} />
      {known ? known.label() : convertCase(status, "title")}
    </Badge>
  );
}
