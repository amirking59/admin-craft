import dayjs from "dayjs";
import { Button } from "@/components/ui/button";
import { DateCalendar } from "@/components/date-calendar";
import { calendarInitialFocus } from "@/components/ui/calendar";
import { inputTriggerClassName } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface BaseDatePickerProps {
  "disabled"?: boolean;
  "placeholder"?: string;
  "aria-invalid"?: boolean;
}

interface SingleDatePickerProps extends BaseDatePickerProps {
  mode?: "single";
  value: string | null;
  onChange: (date: string | null) => void;
}

interface RangeDatePickerProps extends BaseDatePickerProps {
  mode?: "range";
  value: {
    from: string | null;
    to: string | null;
  } | null;
  onChange: (
    range: {
      from: string | null;
      to: string | null;
    } | null,
  ) => void;
}

type DatePickerProps = SingleDatePickerProps | RangeDatePickerProps;

/** A timestamp as the calendar day it falls on, in local time, as the calendar takes it ("2026-10-16"). */
const toDay = (timestamp: string) => dayjs(timestamp).format("YYYY-MM-DD");

function DatePicker({ disabled, placeholder, mode, onChange, value, ...props }: DatePickerProps) {
  if (mode === "single") {
    return (
      <Popover>
        <PopoverTrigger
          render={
            <Button
              disabled={disabled}
              variant={"outline"}
              aria-invalid={props["aria-invalid"]}
              className={cn(inputTriggerClassName, !value && "text-muted-foreground hover:text-muted-foreground")}
            />
          }
        >
          {value ? formatDate(value, false) : placeholder}
        </PopoverTrigger>

        <PopoverContent className="w-auto p-0" initialFocus={calendarInitialFocus}>
          <div className="sm:flex">
            <DateCalendar
              mode="single"
              // The calendar works on days ("2026-10-16"); the field keeps the day's start as an ISO timestamp.
              value={value ? toDay(value) : null}
              onValueChange={(day) => onChange(typeof day === "string" ? dayjs(day).toISOString() : null)}
            />
          </div>
        </PopoverContent>
      </Popover>
    );
  } else if (mode === "range") {
    return (
      <Popover>
        <PopoverTrigger
          render={
            <Button
              disabled={disabled}
              variant={"outline"}
              aria-invalid={props["aria-invalid"]}
              className={cn(inputTriggerClassName, !value && "text-muted-foreground hover:text-muted-foreground")}
            />
          }
        >
          {value?.from && value?.to
            ? `${formatDate(dayjs(value.from).toISOString(), false)} - ${formatDate(
                dayjs(value.to).toISOString(),
                false,
              )}`
            : placeholder}
        </PopoverTrigger>

        <PopoverContent className="w-auto p-0" initialFocus={calendarInitialFocus}>
          <div className="sm:flex">
            <DateCalendar
              mode="range"
              value={value?.from && value?.to ? [toDay(value.from), toDay(value.to)] : null}
              onValueChange={(range) =>
                onChange(
                  Array.isArray(range) && range.length === 2
                    ? { from: dayjs(range[0]).toISOString(), to: dayjs(range[1]).toISOString() }
                    : null,
                )
              }
            />
          </div>
        </PopoverContent>
      </Popover>
    );
  }

  return null;
}

export { DatePicker, toDay, type DatePickerProps };
