import dayjs from "dayjs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { inCalendar } from "@/lib/date";
import { formatDate, formatNumber, humanizeDuration } from "@/lib/utils";

/*
 * How a table writes the values most columns hold, so every list reads them the same way:
 * - nothing: `<Dash />`
 * - a moment: `<DateCell>`
 * - an amount of money: `<MoneyCell>`, with the currency in the column's header ("Total (USD)") when it's one for all
 * - a count or any other number: `formatNumber(n)`; the table lines its digits up on its own, and a column of them
 *   takes `meta: { align: "end" }`
 * - a state or a kind: `<StatusBadge>` / `<TypeBadge>`, from `@/components`
 */

/** A cell with nothing to show. */
export const Dash = () => <span className="text-muted-foreground">—</span>;

interface DateCellProps {
  value?: string | null;
  /** `false`: the day only, for what happens on a day rather than at a moment. */
  time?: boolean;
}

/** "3 days ago" within a week; before that the day: "28 Nov", or "23 May 2024" in another year. */
const shortDate = (value: string) => {
  const date = inCalendar(value);
  if (Math.abs(dayjs().diff(date, "day")) < 7) return humanizeDuration(value);
  return date.format(date.year() === inCalendar().year() ? "D MMM" : "D MMM YYYY");
};

/** A moment, short and muted (see `shortDate`), with the full date and time on hover. "—" when there's none. */
export function DateCell({ value, time = true }: DateCellProps) {
  if (!value) return <Dash />;

  return (
    <Tooltip>
      <TooltipTrigger render={<span className="whitespace-nowrap text-muted-foreground" />}>
        {shortDate(value)}
      </TooltipTrigger>
      <TooltipContent>{formatDate(value, time)}</TooltipContent>
    </Tooltip>
  );
}

interface MoneyCellProps {
  value?: number | null;
  /** Its code, muted after the amount: "USD". Leave it out when the column's header names the one currency. */
  currency?: string;
  decimals?: number;
}

/**
 * An amount: "1,250.50", then its currency's code if given. Whole amounts drop the cents ("1,000"); the rest keep all
 * `decimals`, so "129.50" lines up under "4.99". "—" when there's none.
 */
export function MoneyCell({ value, currency, decimals = 2 }: MoneyCellProps) {
  if (value == null) return <Dash />;

  return (
    <span className="whitespace-nowrap">
      {formatNumber(value, decimals, false, !Number.isInteger(value))}
      {currency && <span className="ms-1 text-xs text-muted-foreground">{currency}</span>}
    </span>
  );
}
