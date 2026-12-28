import { m } from "@/paraglide/messages.js";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ComboboxInput as ComboboxInputPrimitive, ComboboxTrigger } from "@ui-sdk/react/combobox";
import { createCommandController } from "@ui-sdk/react/command";
import { useDebounceValue, useResizeObserver } from "usehooks-ts";
import { Check, ChevronLeft, ChevronRight, ListFilter as FilterIcon, Plus, Search, X } from "lucide-react";
import { useTableContext } from "@/components/data-table/table-context";
import type { FilterDef, FilterOption, FilterOptions, FilterValue } from "@/components/data-table/types";
import dayjs from "dayjs";
import { NumericFormat } from "react-number-format";
import {
  datePresets,
  dateRangePresets,
  filtersArrayToObject,
  isFilterValueEmpty,
  parseRange,
  toRange,
} from "@/components/data-table/utils";
import { TextField } from "@/components/form/text-field";
import { useAppForm } from "@/components/form/use-app-form";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Calendar, calendarInitialFocus } from "@/components/ui/calendar";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  isRowPress,
} from "@/components/ui/combobox";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList, CommandPage } from "@/components/ui/command";
import { toDay } from "@/components/ui/date-picker";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { InputGroup, InputGroupInput } from "@/components/ui/input-group";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { formatDate, formatNumber } from "@/lib/utils";

/** A filter picked from a list of options, given up front or loaded from the server. */
type ListFilter = Extract<FilterDef, { type: "select" | "multiselect" }>;
const isListFilter = (filter: FilterDef): filter is ListFilter =>
  filter.type === "select" || filter.type === "multiselect";
/** A filter picked on a calendar. */
const isCalendarFilter = (filter: FilterDef) => filter.type === "date" || filter.type === "dateRange";

/** A range filter's value as it reads: "$100 – $500", "from $100", "to $500", and dates the same way. */
const formatRange = (filter: FilterDef, value: FilterValue) => {
  const format =
    filter.formatValue ??
    (filter.type === "dateRange"
      ? (end: FilterValue) => formatDate(String(end), false)
      : (end: FilterValue) => formatNumber(Number(end)));
  const [from, to] = parseRange(value);
  if (from && to) return `${format(from)} – ${format(to)}`;
  return from ? `${m.table_from()} ${format(from)}` : `${m.table_to()} ${format(to)}`;
};

/** `options`: a list filter's options, for its values' labels. */
export const formatFilterValue = (filter: FilterDef, value: FilterValue, options: FilterOption[]) => {
  if (filter.type === "number" || filter.type === "dateRange") return formatRange(filter, value);
  if (filter.formatValue) return filter.formatValue(value);
  if (filter.type === "date") return formatDate(String(value), false);
  const labels = new Map(options.map((option) => [option.value, option.label]));
  return [value]
    .flat()
    .map((v) => labels.get(v) ?? v)
    .join(", ");
};

/**
 * A list filter's options for what's typed in its search line: `options()`, or what its `useOptions` hook loads for
 * it (after a pause), for a list kept on the server. `remote`: the server matched them to the search already, so the
 * list shows them as they are. What's loaded is remembered, so its chip can name a pick by its label.
 */
function useFilterOptions(filter: ListFilter, search: string) {
  const { rememberLabels } = useFilterBar();
  const [debounced] = useDebounceValue(search.trim(), 300);
  const useOptions =
    "useOptions" in filter ? filter.useOptions : (): FilterOptions => ({ items: filter.options(), loading: false });
  // A filter's options are given or loaded for its whole life, so this is the same hook on every render.
  // oxlint-disable-next-line react/hooks
  const { items, loading, remote = false } = useOptions(debounced);

  useEffect(() => {
    if ("useOptions" in filter) rememberLabels(filter.name, items);
  }, [filter, items, rememberLabels]);

  return { options: items, loading, remote };
}

/** The editor of a filter that's a field (text, number or custom), inside its form field. */
const fieldInput = (filter: FilterDef, value: FilterValue, onChange: (value: string) => void) => {
  if (filter.type === "text")
    return <TextField icon={filter.pinned ? Search : undefined} placeholder={filter.label()} clearable />;
  if (filter.type === "number") return <RangeInputs value={value} onChange={onChange} />;
  if (filter.type === "custom") return filter.input();
  return null;
};

// The URL holds strings while a field may hold a number (500 vs "500"), so compare as strings.
const asStrings = (value: unknown) => (Array.isArray(value) ? value.map(String) : String(value ?? ""));
const sameValue = (a: unknown, b: unknown) => JSON.stringify(asStrings(a)) === JSON.stringify(asStrings(b));

// How wide the table is for each `meta.showFrom`, in rem: the container queries of TableView's HIDDEN_BELOW.
const SHOWN_FROM = { sm: 28, md: 42, lg: 56 } as const;

/** The columns on screen, by id: not the hidden ones, nor those left out at this width (`meta.showFrom`). */
function useColumnsOnScreen(container: React.RefObject<HTMLElement | null>) {
  const { table } = useTableContext();
  // The steps that fit, so a resize redraws the table only as a column comes or goes.
  const [fitting, setFitting] = useState("sm md lg");
  useResizeObserver({
    ref: container as React.RefObject<HTMLElement>,
    onResize: ({ width = 0 }) => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      setFitting(
        Object.entries(SHOWN_FROM)
          .filter(([, from]) => width >= from * rem)
          .map(([step]) => step)
          .join(" "),
      );
    },
  });
  const steps = fitting.split(" ");
  return new Set(
    table
      .getVisibleLeafColumns()
      .filter(({ columnDef: { meta } }) => !meta?.showFrom || steps.includes(meta.showFrom))
      .map((column) => column.id),
  );
}

/** What the filter bar's parts share: the filters, their draft form, and which one is being edited or added. */
function useFilterBarState(container: React.RefObject<HTMLElement | null>) {
  const { table } = useTableContext();
  const onScreen = useColumnsOnScreen(container);
  const filters = useMemo(() => table.options.meta?.filters ?? [], [table.options.meta?.filters]);

  const appliedKey = JSON.stringify(filtersArrayToObject(table.state.columnFilters));
  const applied = useMemo<Record<string, FilterValue>>(() => JSON.parse(appliedKey), [appliedKey]);

  // The filter whose chip editor is open, and the one whose editor is open *or still closing* (its chip stays until
  // the close animation ends, even with no value, and its draft is kept until then).
  const [editing, setEditing] = useState<string | null>(null);
  const [active, setActive] = useState<string | null>(null);
  // A text or number filter picked in "+ Filter": its chip shows, then its editor opens under it. Two renders, as a
  // press on the chip would: a popover that mounts already open doesn't take focus.
  const openChip = (name: string) => {
    flushSync(() => setActive(name));
    setEditing(name);
  };
  // A date filter's "Custom…" dialog. The name stays after closing, so the title holds through the close animation.
  const [custom, setCustom] = useState<{ name: string; open: boolean } | null>(null);
  const customFilter = filters.find((filter) => filter.name === custom?.name);

  // A list filter's options, for its chip's labels: its own, or every one its `useOptions` has loaded so far.
  const loadedLabels = useRef(new Map<string, Map<string, string>>()).current;
  const rememberLabels = (name: string, options: FilterOption[]) => {
    const labels = loadedLabels.get(name) ?? new Map<string, string>();
    for (const option of options) labels.set(option.value, option.label);
    loadedLabels.set(name, labels);
  };
  const optionsOf = (filter: FilterDef): FilterOption[] => {
    if (!isListFilter(filter)) return [];
    if ("options" in filter) return filter.options();
    return [...(loadedLabels.get(filter.name) ?? [])].map(([value, label]) => ({ value, label }));
  };

  // One draft form for all filters, so a filter's onValueChange can reach the others.
  const form = useAppForm({
    defaultValues: Object.fromEntries(filters.map((filter) => [filter.name, applied[filter.name] ?? ""])) as Record<
      string,
      FilterValue
    >,
  });

  const apply = () => {
    table.setColumnFilters(
      Object.entries(form.state.values)
        .filter(([, value]) => !isFilterValueEmpty(value))
        .map(([id, value]) => ({ id, value })),
    );
  };

  // Show what's applied: after the URL changes from outside (back button, a link, "Reset"), and after an editor
  // has closed without applying, which drops its draft. The open editors keep their drafts.
  useEffect(() => {
    for (const filter of filters) {
      if (filter.name === active) continue;
      const value = applied[filter.name] ?? "";
      // A sync, not an edit: no listeners (they would re-apply), no validation, no touched state.
      if (!sameValue(form.getFieldValue(filter.name), value)) {
        form.setFieldValue(filter.name, value, { dontRunListeners: true, dontValidate: true, dontUpdateMeta: true });
      }
    }
  }, [applied, active, filters, form]);

  // A value picked outside a chip's editor ("+ Filter", the "Custom…" dialog).
  const setFilter = (name: string, value: FilterValue) => {
    form.setFieldValue(name, value, { dontRunListeners: true });
    filters.find((filter) => filter.name === name)?.onValueChange?.(form);
    apply();
  };

  const remove = (name: string) => {
    form.setFieldValue(name, "");
    apply();
  };

  // A field that applies as you type, after a pause: a pinned filter.
  const liveField = (filter: FilterDef) => (
    <form.AppField
      name={filter.name}
      listeners={{
        onChange: () => {
          filter.onValueChange?.(form);
          apply();
        },
        onChangeDebounceMs: 300,
      }}
    >
      {(field) => fieldInput(filter, field.state.value, field.handleChange)}
    </form.AppField>
  );

  const pinned = filters.filter((filter) => filter.pinned);
  // Under its column's name (see ColumnFilter), while that's on screen; otherwise it's one of the rest.
  const inColumn = new Map(
    filters.flatMap((filter) =>
      !filter.pinned && filter.column && onScreen.has(filter.column) ? [[filter.column, filter] as const] : [],
    ),
  );
  const rest = filters.filter((filter) => !filter.pinned && inColumn.get(filter.column ?? "") !== filter);
  const chips = rest.filter((filter) => filter.name in applied || filter.name === active);
  // In "+ Filter": a filter with options or dates always (its values can be picked there, like Linear); others
  // until they have a chip.
  const addable = rest.filter(
    (filter) =>
      isListFilter(filter) || isCalendarFilter(filter) || (!(filter.name in applied) && filter.name !== active),
  );

  return {
    table,
    filters,
    applied,
    editing,
    setEditing,
    setActive,
    openChip,
    custom,
    setCustom,
    customFilter,
    optionsOf,
    rememberLabels,
    form,
    apply,
    setFilter,
    remove,
    liveField,
    pinned,
    inColumn,
    rest,
    chips,
    addable,
  };
}

const FilterBarContext = createContext<ReturnType<typeof useFilterBarState> | null>(null);

export function useFilterBar() {
  const state = useContext(FilterBarContext);
  if (!state) throw new Error("The filter bar's parts go inside FilterBarProvider.");
  return state;
}

/** Whether any column has a filter's box under its name. Never in a table with no filter bar (SimpleDataTable). */
export const useHasColumnFilters = () => !!useContext(FilterBarContext)?.inColumn.size;

/**
 * The table's filters, read from and written to the URL through the table's column filters, for its parts:
 * - FilterButton, in the table's header: "+ Filter" lists the unset ones, with a line to type into, so a long list
 *   stays easy to use; a text or number filter picked there gets its chip, with its editor open under it
 * - PinnedFilters, first in the header: they sit inline and apply as you type
 * - FilterBar, below it: the rest show once set, each as a button group (the filter, and × to remove it), the filter
 *   opening it alone in a popover, then a "+" to add another
 * - ColumnFilter, in the table: a filter that names its `column` has a box under that column's name instead
 */
export function FilterBarProvider({
  container,
  children,
}: {
  /** What the table is as wide as, to know which columns are on screen. */
  container: React.RefObject<HTMLElement | null>;
  children: React.ReactNode;
}) {
  return <FilterBarContext.Provider value={useFilterBarState(container)}>{children}</FilterBarContext.Provider>;
}

/**
 * "+ Filter": in the table's header, an icon with how many filters are set (pinned ones and a column's show where they
 * are); `plus`, the "+" after the chips.
 */
export function FilterButton({ plus = false }: { plus?: boolean }) {
  const { rest, applied, addable, openChip, setCustom, setFilter } = useFilterBar();
  if (addable.length === 0) return null;

  return (
    <AddFilterMenu
      plus={plus}
      filters={addable}
      count={rest.filter((filter) => filter.name in applied).length}
      onPick={openChip}
      onCustom={(name) => setCustom({ name, open: true })}
      values={applied}
      onChange={setFilter}
    />
  );
}

/** The pinned filters, usually the table's search box, in the bar over the table (see DataTableActions). */
export function PinnedFilters() {
  const { pinned, liveField } = useFilterBar();

  return pinned.map((filter) => (
    <div key={filter.name} className="min-w-0 flex-1 @2xl:w-64 @2xl:flex-none">
      {liveField(filter)}
    </div>
  ));
}

/** The table's set filters, as chips, then a "+" to add another; and a "Custom…" date's dialog. */
export function FilterBar() {
  const { table, applied, custom, setCustom, customFilter, optionsOf, setFilter, remove, chips } = useFilterBar();

  return (
    <>
      {chips.length > 0 && (
        // On a phone the chips scroll sideways instead of wrapping.
        <div className="mb-4 flex [scrollbar-width:none] items-center gap-2 overflow-x-auto md:flex-wrap md:overflow-visible [&::-webkit-scrollbar]:hidden">
          {chips.map((filter) => {
            const value = applied[filter.name];
            const label = filter.label();

            return (
              <ButtonGroup key={filter.name} className="shrink-0">
                <FilterField
                  filter={filter}
                  trigger={
                    <Button variant="outline" size="sm" className="max-w-72 min-w-28 justify-start font-normal" />
                  }
                >
                  <span className="text-muted-foreground">{value ? `${label}:` : label}</span>
                  {value && (
                    <span className="truncate-auto font-medium">
                      {formatFilterValue(filter, value, optionsOf(filter))}
                    </span>
                  )}
                </FilterField>

                {value && (
                  <Button
                    variant="outline"
                    size="icon-sm"
                    aria-label={m.remove_x({ x: label })}
                    className="text-muted-foreground"
                    onClick={() => remove(filter.name)}
                  >
                    <X />
                  </Button>
                )}
              </ButtonGroup>
            );
          })}

          <FilterButton plus />

          {Object.keys(applied).length > 0 && (
            <Button variant="ghost" size="sm" className="shrink-0" onClick={() => table.resetColumnFilters(true)}>
              {m.table_reset_filters()}
            </Button>
          )}
        </div>
      )}

      {/* A date's "Custom…" (from the header's "+ Filter"): its value is picked here; the filter is added once a day
          (or range) is picked. */}
      <Dialog
        open={!!custom?.open}
        onOpenChange={(open) => !open && setCustom((current) => current && { ...current, open: false })}
      >
        <DialogContent className="w-auto" initialFocus={calendarInitialFocus}>
          <DialogHeader>
            <DialogTitle>{customFilter?.label()}</DialogTitle>
          </DialogHeader>
          {custom && (
            <FilterCalendar
              range={customFilter?.type === "dateRange"}
              // The dialog's own padding and background, not a second inset.
              className="bg-transparent p-0"
              value={applied[custom.name] ?? ""}
              onChange={(next) => {
                setFilter(custom.name, next);
                setCustom({ ...custom, open: false });
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

/**
 * A filter's button (a chip, or a box under its column's name) and the editor it opens. Every change applies at once,
 * like Linear: picking an option right away, typing after a pause.
 */
export function FilterField({
  filter,
  trigger,
  children,
}: {
  filter: FilterDef;
  trigger: React.ReactElement;
  /** What the button says. */
  children: React.ReactNode;
}) {
  const { form, apply, editing, setEditing, setActive } = useFilterBar();
  const calendar = isCalendarFilter(filter);
  const chip: ChipProps = {
    open: editing === filter.name,
    onOpenChange: (open) => {
      setEditing(open ? filter.name : null);
      if (open) setActive(filter.name);
    },
    onOpenChangeComplete: (open) => {
      if (!open) setActive((current) => (current === filter.name ? null : current));
    },
    trigger,
    triggerContent: children,
  };

  return (
    <form.AppField
      name={filter.name}
      listeners={{
        onChange: () => {
          filter.onValueChange?.(form);
          apply();
        },
        onChangeDebounceMs: isListFilter(filter) || calendar ? 0 : 300,
      }}
    >
      {(field) =>
        isListFilter(filter) ? (
          <OptionsEditor
            {...chip}
            filter={filter}
            value={field.state.value}
            onChange={(next, close) => {
              field.handleChange(next);
              if (close) setEditing(null);
            }}
          />
        ) : (
          <FilterEditor {...chip} calendar={calendar}>
            {calendar ? (
              <FilterCalendar
                range={filter.type === "dateRange"}
                value={field.state.value}
                onChange={(next) => {
                  field.handleChange(next);
                  setEditing(null);
                }}
              />
            ) : (
              <FieldEditor label={filter.label()}>
                {fieldInput(filter, field.state.value, field.handleChange)}
              </FieldEditor>
            )}
          </FilterEditor>
        )
      }
    </form.AppField>
  );
}

/** A chip, and the editor it opens under it, on every screen size. */
interface ChipProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** After the open or close animation ends. */
  onOpenChangeComplete: (open: boolean) => void;
  trigger: React.ReactElement;
  triggerContent: React.ReactNode;
}

/** A date, text or number filter's editor: a popover holding a calendar, or a FieldEditor. */
function FilterEditor({
  open,
  onOpenChange,
  onOpenChangeComplete,
  trigger,
  triggerContent,
  calendar,
  children,
}: ChipProps & { calendar: boolean; children: React.ReactNode }) {
  return (
    <Popover open={open} onOpenChange={onOpenChange} onOpenChangeComplete={onOpenChangeComplete}>
      <PopoverTrigger render={trigger}>{triggerContent}</PopoverTrigger>
      {/* The first field takes focus (UI SDK skips that when opened by touch, so a phone's keyboard stays down); a
          calendar is the picker itself, so the popover fits it, as DatePicker's does. A FieldEditor is as wide as in
          "+ Filter", so it's the same popover there and here. */}
      <PopoverContent
        align="start"
        initialFocus={calendar ? calendarInitialFocus : undefined}
        className={calendar ? "w-auto p-0" : "w-56 gap-0 p-0"}
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}

/**
 * A list filter's editor, as Linear shows it: a search line, then one row per option with a checkbox. Picking applies
 * at once. With several picks, every pick toggles its option: from the checkbox (or the keyboard) the list stays for
 * more picks, from the rest of the row the editor closes. A combobox whose input is in its popup, opened by the chip.
 */
function OptionsEditor({
  open,
  onOpenChange,
  onOpenChangeComplete,
  trigger,
  triggerContent,
  filter,
  value,
  onChange,
}: ChipProps & {
  filter: ListFilter;
  value: unknown;
  /** `close`: the pick was a press on a row, so the editor closes (see isRowPress). */
  onChange: (value: FilterValue, close: boolean) => void;
}) {
  const [chip, setChip] = useState<HTMLButtonElement | null>(null);
  const [query, setQuery] = useState("");
  const { options, loading, remote } = useFilterOptions(filter, query);
  const multiple = filter.type === "multiselect";
  const labels = new Map(options.map((option) => [option.value, option.label]));
  const icons = new Map(options.map((option) => [option.value, option.icon]));
  const selected = [value].flat().filter((v): v is string => typeof v === "string" && v !== "");

  return (
    <Combobox<string>
      items={options.map((option) => ({ value: option.value, label: option.label }))}
      {...(multiple
        ? { multiple: true as const, value: selected }
        : { multiple: false as const, value: selected[0] ?? null })}
      onValueChange={(next: string | string[] | null, details: { reason: string; event?: Event }) =>
        onChange(next ?? "", !multiple || isRowPress(details))
      }
      itemToLabel={(v) => labels.get(v) ?? v}
      // The server matched the options to the search already.
      filter={remote ? false : undefined}
      query={query}
      onQueryChange={setQuery}
      open={open}
      onOpenChange={(next) => {
        if (next) setQuery("");
        onOpenChange(next);
      }}
      onOpenChangeComplete={(next) => {
        if (!next) chip?.focus();
        onOpenChangeComplete(next);
      }}
      autoHighlight
    >
      <ComboboxTrigger ref={setChip} render={trigger}>
        {triggerContent}
      </ComboboxTrigger>
      <ComboboxContent anchor={chip} className="w-64 min-w-0">
        <ComboboxInputPrimitive
          autoFocus
          aria-label={filter.label()}
          placeholder={m.table_filter_search()}
          className="w-full border-b bg-transparent px-3 py-2.5 text-sm outline-none placeholder:text-muted-foreground"
        />
        <ComboboxEmpty className="px-3 text-start">{loading ? <LoadingRows /> : m.no_items_found()}</ComboboxEmpty>
        <ComboboxList className="max-h-72 overflow-y-auto p-1">
          {({ value: v }: { value: string }) => {
            const Icon = icons.get(v);
            return (
              <ComboboxItem key={v} value={v} indicator={multiple ? "checkbox" : "check"}>
                {Icon && <Icon className="size-4 text-muted-foreground" />}
                <span className="truncate-auto">{labels.get(v)}</span>
              </ComboboxItem>
            );
          }}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}

/** Placeholder rows while a list's options load from the server. */
const LoadingRows = () => (
  <div className="flex flex-col gap-1">
    {Array.from({ length: 4 }).map((_, index) => (
      <Skeleton key={index} className="h-6" />
    ))}
  </div>
);

/**
 * A date filter's editor: a calendar, which applies and closes like a single-pick list.
 * - one day: the day's start as an ISO string, as from DateField; picking the selected day again clears it
 * - `range`: the first click picks the first day and the second the last (the same day twice: just that day), as
 *   "from..to", the first day's start and the last day's end; until then it shows what's applied
 */
function FilterCalendar({
  range = false,
  value,
  onChange,
  className,
}: {
  range?: boolean;
  value: FilterValue;
  onChange: (value: string) => void;
  className?: string;
}) {
  if (range) {
    const [from, to] = parseRange(value);
    return (
      <Calendar
        mode="range"
        className={className}
        value={from && to ? [toDay(from), toDay(to)] : null}
        onValueChange={(days) => {
          if (Array.isArray(days) && days.length === 2)
            onChange(toRange(dayjs(days[0]).startOf("day").toISOString(), dayjs(days[1]).endOf("day").toISOString()));
        }}
      />
    );
  }

  return (
    <Calendar
      mode="single"
      deselectable
      className={className}
      value={value ? toDay(String(value)) : null}
      onValueChange={(day) => onChange(typeof day === "string" ? dayjs(day).toISOString() : "")}
    />
  );
}

/** A number filter's two ends, "from" and "to", either of which may be left empty. */
function RangeInputs({ value, onChange }: { value: FilterValue; onChange: (value: string) => void }) {
  const [from, to] = parseRange(value);
  const end = (current: string, placeholder: string, next: (typed: string) => string) => (
    <InputGroup>
      <NumericFormat
        customInput={InputGroupInput}
        aria-label={placeholder}
        placeholder={placeholder}
        thousandSeparator
        allowNegative={false}
        valueIsNumericString
        value={current}
        // Only typing: a new `value` from outside also calls this, and must not write itself back.
        onValueChange={(values, { source }) => source === "event" && onChange(next(values.value))}
      />
    </InputGroup>
  );

  return (
    <div className="grid grid-cols-2 gap-2">
      {end(from, m.table_from(), (typed) => toRange(typed, to))}
      {end(to, m.table_to(), (typed) => toRange(from, typed))}
    </div>
  );
}

interface AddFilterMenuProps {
  /** The "+" after the chips, rather than the header's filter icon. */
  plus: boolean;
  filters: FilterDef[];
  /** How many filters are set, shown on the button. */
  count: number;
  /** The applied values, so a filter's page shows what's already picked. */
  values: Record<string, FilterValue>;
  /** A filter without options or dates was picked (the popover closes): its chip takes over, with its editor open. */
  onPick: (name: string) => void;
  /** A filter's new value, picked on its page. */
  onChange: (name: string, value: FilterValue) => void;
  /** A date filter's "Custom…". */
  onCustom: (name: string) => void;
}

/** A popup's header: what it edits, with a way back to the filters in "+ Filter". */
function EditorHeader({ label, onBack }: { label: string; onBack?: () => void }) {
  return (
    <div className="flex h-9 items-center gap-1 border-b px-3 text-sm font-medium">
      {onBack && (
        <Button variant="ghost" size="icon-xs" className="-ms-2" aria-label={m.table_back()} onClick={onBack}>
          <ChevronLeft className="rtl:rotate-180" />
        </Button>
      )}
      {label}
    </div>
  );
}

/** A text or number filter's editor, under its chip: the filter's name, then its field. */
function FieldEditor({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div data-slot="field-editor">
      <EditorHeader label={label} />
      <div className="p-2">{children}</div>
    </div>
  );
}

/** Whether the open page's options come from the server (so the list keeps them as they are), and are loading. */
type OptionsStatus = { remote: boolean; loading: boolean };

/**
 * "+ Filter": a command list in a popover, with a line to type into, so a long list stays easy to use. A filter with
 * options opens them on a page of its own, like Linear, with a way back (or Backspace in the empty search line). A
 * date filter offers "1 day ago" … "1 year ago" the same way, plus "Custom…" (a range: "Today", "Last 7 days" …).
 * Anything else (text, a number) closes the popover and gets its chip, with its editor open under it, applied as
 * you type.
 */
function AddFilterMenu({ plus, filters, count, values, onPick, onChange, onCustom }: AddFilterMenuProps) {
  const [open, setOpen] = useState(false);
  const [command] = useState(createCommandController);
  const [pages, setPages] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<OptionsStatus>({ remote: false, loading: false });
  const input = useRef<HTMLInputElement>(null);
  const page = filters.find((filter) => filter.name === pages.at(-1));
  const listPage = page && isListFilter(page);

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      // Back to the list once closed, so it opens on the list next time.
      onOpenChangeComplete={(next) => {
        if (next) return;
        setPages([]);
        setQuery("");
      }}
    >
      <Tooltip>
        <TooltipTrigger
          render={
            <PopoverTrigger
              render={
                plus ? (
                  // Dashed, so it reads as a slot for one more chip rather than another chip.
                  <Button
                    variant="outline"
                    size="icon-sm"
                    aria-label={m.table_add_filter()}
                    className="border-dashed text-muted-foreground"
                  />
                ) : (
                  <Button
                    variant="outline"
                    size="icon-sm"
                    aria-label={count ? m.table_filter_active({ count }) : m.table_filter()}
                    className="relative"
                  />
                )
              }
            />
          }
        >
          {plus ? <Plus /> : <FilterIcon />}
          {!plus && count > 0 && (
            <span className="absolute -end-1.5 -top-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-medium text-primary-foreground">
              {count}
            </span>
          )}
        </TooltipTrigger>
        <TooltipContent>{plus ? m.table_add_filter() : m.table_filter()}</TooltipContent>
      </Tooltip>
      {/* The "+" opens under the chips, in line with their start. */}
      <PopoverContent align={plus ? "start" : "end"} className={`gap-0 p-0 ${page ? "w-60" : "w-56"}`}>
        <Command
          controller={command}
          pages={pages}
          onPagesChange={setPages}
          query={query}
          onQueryChange={setQuery}
          filter={listPage && status.remote ? false : undefined}
          autoHighlight
          className="rounded-none! bg-transparent p-0"
        >
          {page && (
            <EditorHeader
              label={page.label()}
              onBack={() => {
                command.pop();
                input.current?.focus();
              }}
            />
          )}
          <CommandInput
            ref={input}
            autoFocus
            aria-label={page ? page.label() : m.table_filter_by()}
            placeholder={page ? m.table_filter_search() : m.table_filter_by()}
          />
          <CommandEmpty className="px-3 py-2 text-start text-muted-foreground">
            {listPage && status.loading ? <LoadingRows /> : m.no_items_found()}
          </CommandEmpty>
          <CommandList className="p-1">
            <CommandPage>
              {filters.map((filter) => {
                const hasPage = isListFilter(filter) || isCalendarFilter(filter);
                return (
                  <CommandItem
                    key={filter.name}
                    value={filter.name}
                    label={filter.label()}
                    page={hasPage ? filter.name : undefined}
                    onSelect={
                      hasPage
                        ? undefined
                        : () => {
                            setOpen(false);
                            onPick(filter.name);
                          }
                    }
                  >
                    <span className="flex-1 truncate">{filter.label()}</span>
                    {hasPage && <ChevronRight className="text-muted-foreground rtl:rotate-180" />}
                  </CommandItem>
                );
              })}
            </CommandPage>
            {filters.filter(isListFilter).map((filter) => (
              <CommandPage key={filter.name} value={filter.name}>
                {/* Only the open page loads its options. */}
                {page === filter && (
                  <OptionItems
                    filter={filter}
                    query={query}
                    value={values[filter.name]}
                    onStatusChange={setStatus}
                    onChange={(next, close) => {
                      onChange(filter.name, next);
                      if (close) setOpen(false);
                    }}
                  />
                )}
              </CommandPage>
            ))}
            {filters.filter(isCalendarFilter).map((filter) => (
              // A preset applies at once; "Custom…" opens a dialog to pick the date (or range).
              <CommandPage key={filter.name} value={filter.name}>
                {(filter.type === "dateRange" ? dateRangePresets() : datePresets()).map((preset) => (
                  <CommandItem
                    key={preset.value}
                    value={`${filter.name}:${preset.value}`}
                    label={preset.label}
                    onSelect={() => {
                      onChange(filter.name, preset.value);
                      setOpen(false);
                    }}
                  >
                    {preset.label}
                  </CommandItem>
                ))}
                <CommandItem
                  value={`${filter.name}:custom`}
                  label={m.table_custom()}
                  onSelect={() => {
                    setOpen(false);
                    onCustom(filter.name);
                  }}
                >
                  {m.table_custom()}
                </CommandItem>
              </CommandPage>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

// A pick by a click on the row, not on its checkbox and not from the keyboard: that one toggles and closes.
const isRowClick = (event: Event) =>
  event instanceof MouseEvent &&
  !(event.target instanceof Element && event.target.closest("[data-slot=command-item-checkbox]"));

interface OptionItemsProps {
  filter: ListFilter;
  /** What's typed in the search line, for options from the server. */
  query: string;
  value: FilterValue | undefined;
  onStatusChange: (status: OptionsStatus) => void;
  /** `close`: the pick was a row click (or a single pick), so the popover closes. */
  onChange: (value: FilterValue, close: boolean) => void;
}

/** A list filter's page in "+ Filter": a checkbox per option, in front, as in the chip's editor. */
function OptionItems({ filter, query, value, onStatusChange, onChange }: OptionItemsProps) {
  const { options, loading, remote } = useFilterOptions(filter, query);
  const multiple = filter.type === "multiselect";
  const selected = [value ?? []].flat().filter((v) => v !== "");

  useEffect(() => onStatusChange({ remote, loading }), [remote, loading, onStatusChange]);

  return options.map((option) => {
    const checked = selected.includes(option.value);
    return (
      <CommandItem
        key={option.value}
        value={`${filter.name}:${option.value}`}
        label={option.label}
        aria-checked={checked}
        data-checked={checked ? "" : undefined}
        className={multiple ? undefined : "pe-8"}
        onSelect={(event) => {
          const next = multiple
            ? checked
              ? selected.filter((v) => v !== option.value)
              : [...selected, option.value]
            : checked
              ? ""
              : option.value;
          onChange(next, !multiple || isRowClick(event));
        }}
      >
        {/* Several picks: a checkbox in front. One pick: a check mark at the end, as in the chip's list. */}
        {multiple && (
          <span data-slot="command-item-checkbox" className="-m-1 shrink-0 p-1">
            <span className="flex size-4 items-center justify-center rounded-[4px] border border-input group-data-checked/command-item:border-primary group-data-checked/command-item:bg-primary group-data-checked/command-item:text-primary-foreground">
              {checked && <Check className="size-3! text-current" />}
            </span>
          </span>
        )}
        {option.icon && <option.icon className="text-muted-foreground" />}
        <span className="truncate-auto">{option.label}</span>
        {!multiple && checked && <Check className="absolute end-2" />}
      </CommandItem>
    );
  });
}
