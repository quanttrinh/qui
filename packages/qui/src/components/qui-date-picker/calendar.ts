/** Calendar math on `yyyy-mm-dd` strings, which compare correctly as text. */

import { perLocale } from "../shared/helpers/locale";

const EARLIEST = "0001-01-01";
const LATEST = "9999-12-31";
const DAYS_PER_WEEK = 7;

/** Gregorian dates with Latin digits, to match the mask in every locale. */
const FORMAT_BASE: Intl.DateTimeFormatOptions = {
  calendar: "gregory",
  numberingSystem: "latn",
  timeZone: "UTC",
};

function toDate(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`);
}

function toIso(date: Date): string {
  return date.getUTCFullYear() > 9999 ? LATEST : date.toISOString().slice(0, 10);
}

/** Whether the calendar has this date; `Date` alone would roll 31 February over. */
export function isRealDate(iso: string): boolean {
  const date = toDate(iso);
  return !Number.isNaN(date.getTime()) && toIso(date) === iso;
}

export function today(): string {
  const now = new Date();
  return toIso(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
}

function addDays(iso: string, count: number): string {
  const date = toDate(iso);
  date.setUTCDate(date.getUTCDate() + count);
  return toIso(date);
}

/** Moves by months and keeps the day, or uses the last day of a shorter month. */
export function addMonths(iso: string, count: number): string {
  const date = toDate(iso);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + count + 1, 0);
  date.setUTCDate(Math.min(day, date.getUTCDate()));
  return toIso(date);
}

export interface DateRange {
  readonly min: string;
  readonly max: string;
}

export function dateRange(min: string | undefined, max: string | undefined): DateRange {
  return {
    min: min !== undefined && isRealDate(min) ? min : EARLIEST,
    max: max !== undefined && isRealDate(max) ? max : LATEST,
  };
}

export function clampDate(iso: string, { max, min }: DateRange): string {
  if (iso > max) {
    return max;
  }
  return iso < min ? min : iso;
}

/** Whether any day whose text starts with `prefix` (a year or a month) is in range. */
export function overlaps(prefix: string, { max, min }: DateRange): boolean {
  return prefix >= min.slice(0, prefix.length) && prefix <= max.slice(0, prefix.length);
}

function weekOffset(iso: string, firstDay: number): number {
  return (toDate(iso).getUTCDay() - firstDay + DAYS_PER_WEEK) % DAYS_PER_WEEK;
}

/** Six weeks filled up with days of the neighboring months, without days after the last supported year. */
export function monthWeeks(iso: string, firstDay: number): (string | undefined)[][] {
  const first = `${iso.slice(0, 7)}-01`;
  const offset = weekOffset(first, firstDay);
  let previous = "";
  return Array.from({ length: 6 }, (_week, row) =>
    Array.from({ length: DAYS_PER_WEEK }, (_day, column) => {
      const day = addDays(first, row * DAYS_PER_WEEK + column - offset);
      // `addDays` stops at the last supported day.
      const isPastEnd = day === previous;
      previous = day;
      return isPastEnd ? undefined : day;
    }),
  );
}

/** The cursor's day in each month of its year, in rows of three. */
export function yearMonths(cursor: string): string[][] {
  const january = 1 - Number(cursor.slice(5, 7));
  return [0, 3, 6, 9].map((row) =>
    [0, 1, 2].map((column) => addMonths(cursor, january + row + column)),
  );
}

interface LocaleFormat {
  /** The word for today, such as "Today". */
  readonly today: string;
  readonly day: (iso: string) => string;
  readonly month: (iso: string) => string;
  readonly monthName: (iso: string) => string;
  /** Column headings, starting on Sunday. */
  readonly week: readonly Weekday[];
}

interface Weekday {
  readonly short: string;
  readonly long: string;
}

export interface CalendarFormat extends Omit<LocaleFormat, "week"> {
  /** The first day of the week, where Sunday is 0. */
  readonly firstDay: number;
  /** Column headings, starting at `firstDay`. */
  readonly weekdays: readonly Weekday[];
}

function capitalize(word: string, locale: string): string {
  return word.charAt(0).toLocaleUpperCase(locale) + word.slice(1);
}

const dayNames = new Map<string, string>();
const localeFormats = new Map<string, LocaleFormat>();

/** The word for a day, such as "Day". */
export function dayName(locale: string): string {
  return perLocale(dayNames, locale, () =>
    capitalize(new Intl.DisplayNames(locale, { type: "dateTimeField" }).of("day") ?? "", locale),
  );
}

function createLocaleFormat(locale: string): LocaleFormat {
  const formatter = (options: Intl.DateTimeFormatOptions): ((iso: string) => string) => {
    const format = new Intl.DateTimeFormat(locale, { ...FORMAT_BASE, ...options });
    return (iso) => format.format(toDate(iso));
  };
  const short = formatter({ weekday: "short" });
  const long = formatter({ weekday: "long" });
  return {
    today: capitalize(
      new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(0, "day"),
      locale,
    ),
    week: Array.from({ length: DAYS_PER_WEEK }, (_, index) => {
      // 1 January 2023 was a Sunday.
      const day = addDays("2023-01-01", index);
      return { short: short(day), long: long(day) };
    }),
    day: formatter({ dateStyle: "full" }),
    month: formatter({ month: "long", year: "numeric" }),
    monthName: formatter({ month: "short" }),
  };
}

/** Uses the locale's first day of the week unless `preferredFirstDay` is from 0 to 6. */
function firstDayOfWeek(locale: string, preferredFirstDay?: number): number {
  return preferredFirstDay !== undefined && [0, 1, 2, 3, 4, 5, 6].includes(preferredFirstDay)
    ? preferredFirstDay
    : new Intl.Locale(locale).getWeekInfo().firstDay % DAYS_PER_WEEK;
}

export function calendarFormat(locale: string, preferredFirstDay?: number): CalendarFormat {
  const { week, ...format } = perLocale(localeFormats, locale, createLocaleFormat);
  const firstDay = firstDayOfWeek(locale, preferredFirstDay);
  return { ...format, firstDay, weekdays: [...week.slice(firstDay), ...week.slice(0, firstDay)] };
}

export type CalendarView = "days" | "months";

interface CalendarKey {
  readonly key: string;
  readonly shift: boolean;
  readonly rtl: boolean;
}

/** Where a key moves the cursor, or `undefined` for keys the calendar ignores. */
export function moveCursor(
  cursor: string,
  { key, rtl, shift }: CalendarKey,
  { firstDay, view }: { firstDay: number; view: CalendarView },
): string | undefined {
  const days = view === "days";
  const row = days ? DAYS_PER_WEEK : 3;
  const line = days ? DAYS_PER_WEEK : 12;
  const position = days ? weekOffset(cursor, firstDay) : Number(cursor.slice(5, 7)) - 1;
  const forward = rtl ? -1 : 1;
  const page = days && !shift ? 1 : 12;
  const steps: Partial<Record<string, number>> = {
    ArrowLeft: -forward,
    ArrowRight: forward,
    ArrowUp: -row,
    ArrowDown: row,
    Home: -position,
    End: line - 1 - position,
  };
  const pages: Partial<Record<string, number>> = { PageUp: -page, PageDown: page };
  const step = steps[key];
  if (step !== undefined) {
    return days ? addDays(cursor, step) : addMonths(cursor, step);
  }
  const months = pages[key];
  return months === undefined ? undefined : addMonths(cursor, months);
}
