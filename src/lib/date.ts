import dayjs, { type Dayjs } from "dayjs";
import "dayjs/locale/ar";
import "dayjs/locale/fa";
import { getLocale } from "@/paraglide/runtime.js";

import durationPlugin from "dayjs/plugin/duration";
import relativeTimePlugin from "dayjs/plugin/relativeTime";
import isBetween from "dayjs/plugin/isBetween";
import jalali from "jalali-plugin-dayjs";

dayjs.extend(durationPlugin);
dayjs.extend(relativeTimePlugin);
dayjs.extend(isBetween);
dayjs.extend(jalali);

// "3 months ago" in the page's language. Changing the language reloads the page.
dayjs.locale(getLocale());

/** Persian shows and picks dates in the Jalali calendar, the other languages in the Gregorian one. */
export const isJalali = getLocale() === "fa";

/**
 * A moment (now, by default) in the page's calendar: its `format`, `year`, `startOf("month")`… are that calendar's. For
 * showing dates and counting months. What goes to the API or the URL is an ISO string either way.
 */
export const inCalendar = (date?: string | Date | Dayjs) => dayjs(date).calendar(isJalali ? "jalali" : "gregory");
