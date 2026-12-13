import { Dash } from "@/components/data-table/components/cells";
import { TableAdditional, TableStat } from "@/components/data-table/types";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumber } from "@/lib/utils";

interface StatStripProps {
  stats: TableStat[];
  values?: TableAdditional;
  /** No response yet: each number pulses in its place. */
  loading: boolean;
}

/**
 * The table's totals, in one panel split by hairlines (Vercel's metrics), label over number. The stats are declared, so
 * each holds its place from the first paint (a pulse until the response, "—" if it never says). One row across the
 * table's width; two by two while it's narrower than 42rem, the odd last one spanning both.
 */
export function StatStrip({ stats, values, loading }: StatStripProps) {
  return (
    <div className="@container mb-6">
      {/* The panel's own colour shows through the 1px gaps as the hairlines. */}
      <dl
        className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border @2xl:grid-cols-[repeat(var(--stats),minmax(0,1fr))] @max-2xl:[&>:last-child:nth-child(odd)]:col-span-2"
        style={{ "--stats": stats.length } as React.CSSProperties}
      >
        {stats.map(({ key, label }) => {
          const value = values?.[key];
          return (
            <div key={key} className="min-w-0 bg-card px-4 py-3 whitespace-nowrap">
              <dt className="text-xs text-muted-foreground">{label()}</dt>
              {/* The figure leads: larger, tight, tabular. One line tall, loading or loaded, so nothing below moves. */}
              <dd className="mt-1 flex h-7 items-center text-lg leading-7 font-medium tracking-tight tabular-nums @2xl:text-xl">
                {loading ? <Skeleton className="h-4 w-20" /> : value == null ? <Dash /> : formatNumber(value, 2)}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
