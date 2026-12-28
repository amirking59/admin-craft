import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";
import { type ComponentType, type KeyboardEvent, useRef, useState } from "react";
import { flushSync } from "react-dom";
import dayjs, { type Dayjs } from "dayjs";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { inCalendar, isJalali } from "@/lib/date";
import { cn } from "@/lib/utils";

/** Days are ISO ones, "2026-12-28", in and out, whichever calendar shows them. */
interface DateCalendarProps {
  mode: "single" | "range";
  /** The day, or the range's two. */
  value: string | string[] | null;
  onValueChange: (value: string | string[] | null) => void;
  /** One day: pressing the picked one again clears it. */
  deselectable?: boolean;
  className?: string;
}

const isoDay = (date: Dayjs) => dayjs(date.toDate()).format("YYYY-MM-DD");
const addDays = (day: string, amount: number) => isoDay(dayjs(day).add(amount, "day"));
const addMonths = (day: string, amount: number) => isoDay(inCalendar(day).add(amount, "month"));
const monthStart = (day: string) => isoDay(inCalendar(day).startOf("month"));

/** The weeks a month's days are in, from Saturday, each as its seven days. */
const weeksOf = (month: string) => {
  const next = addMonths(month, 1);
  const weeks: string[][] = [];
  let day = addDays(month, -((dayjs(month).day() + 1) % 7));
  while (day < next) {
    const first = day;
    weeks.push(Array.from({ length: 7 }, (_, index) => addDays(first, index)));
    day = addDays(day, 7);
  }
  return weeks;
};

/** A month of the Jalali calendar, looking and working as Calendar, whose months are Gregorian only. */
function JalaliCalendar({ mode, value, onValueChange, deselectable, className }: DateCalendarProps) {
  const today = isoDay(dayjs());
  const [from, to = from] = [value ?? []].flat();
  // A range's first day, while its last isn't picked yet.
  const [anchor, setAnchor] = useState<string | null>(null);
  const [focused, setFocused] = useState(from ?? today);
  const [month, setMonth] = useState(() => monthStart(from ?? today));
  const grid = useRef<HTMLTableElement>(null);

  const weeks = weeksOf(month);
  // The one day Tab stops at.
  const tabStop = monthStart(focused) === month ? focused : month;
  const weekday = new Intl.DateTimeFormat(getLocale(), { weekday: "narrow" });

  const pick = (day: string) => {
    setFocused(day);
    if (mode === "single") return onValueChange(deselectable && day === from ? null : day);
    if (!anchor) return setAnchor(day);
    setAnchor(null);
    onValueChange(day < anchor ? [day, anchor] : [anchor, day]);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const forward = getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1;
    const moves: Record<string, () => string> = {
      ArrowLeft: () => addDays(tabStop, -forward),
      ArrowRight: () => addDays(tabStop, forward),
      ArrowUp: () => addDays(tabStop, -7),
      ArrowDown: () => addDays(tabStop, 7),
      PageUp: () => addMonths(tabStop, -1),
      PageDown: () => addMonths(tabStop, 1),
    };
    const next = moves[event.key]?.();
    if (!next) return;
    event.preventDefault();
    flushSync(() => {
      setFocused(next);
      setMonth(monthStart(next));
    });
    grid.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
  };

  const turn = (amount: number, label: string) => (
    <Button variant="ghost" size="icon-sm" aria-label={label} onClick={() => setMonth(addMonths(month, amount))}>
      {amount < 0 ? <ChevronLeft className="rtl:rotate-180" /> : <ChevronRight className="rtl:rotate-180" />}
    </Button>
  );

  return (
    <div className={cn("w-fit p-3", className)}>
      <div className="mb-4 flex items-center justify-between">
        {turn(-1, m.previous_month())}
        <span aria-live="polite" className="text-sm font-medium select-none">
          {inCalendar(month).format("MMMM YYYY")}
        </span>
        {turn(1, m.next_month())}
      </div>

      <table ref={grid} role="grid" className="border-collapse" onKeyDown={onKeyDown}>
        <thead>
          <tr>
            {weeks[0].map((day) => (
              <th key={day} className="size-8 text-[0.8rem] font-normal text-muted-foreground select-none">
                {weekday.format(dayjs(day).toDate())}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0]}>
              {week.map((day) => {
                const isPicked = anchor ? day === anchor : day === from || day === to;
                const isInside = !anchor && !!from && !!to && day >= from && day <= to;
                return (
                  <td key={day} role="gridcell" aria-selected={isPicked || isInside} className="pt-2">
                    {/* The range's band, rounded where it starts and ends. */}
                    <div
                      className={cn(
                        isInside && "bg-muted",
                        day === from && "rounded-s-md",
                        day === to && "rounded-e-md",
                      )}
                    >
                      <button
                        type="button"
                        // What `calendarInitialFocus` looks for.
                        data-slot="calendar-day"
                        tabIndex={day === tabStop ? 0 : -1}
                        aria-label={inCalendar(day).format("D MMMM YYYY")}
                        aria-current={day === today ? "date" : undefined}
                        onClick={() => pick(day)}
                        className={cn(
                          "size-8 rounded-md text-sm transition-colors outline-none select-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50",
                          monthStart(day) !== month && "text-muted-foreground",
                          day === today && "bg-muted",
                          isPicked && "bg-primary text-primary-foreground hover:bg-primary",
                        )}
                      >
                        {inCalendar(day).date()}
                      </button>
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The calendar days are picked on, in the page's own: Jalali in Persian, else Gregorian. */
export const DateCalendar: ComponentType<DateCalendarProps> = isJalali ? JalaliCalendar : Calendar;
