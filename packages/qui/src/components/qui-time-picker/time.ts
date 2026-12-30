/** Time math on minutes since midnight. */

const HOUR = 60;
const HALF_DAY = 12 * HOUR;
const DAY = 2 * HALF_DAY;

/** `HH:mm`, with the seconds that databases and native inputs may add. */
const PLAIN_TIME = /^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d(?:\.\d+)?)?$/u;

/** Minutes since midnight, or `undefined` when the text is not `HH:mm`. */
export function parseTime(value: string | undefined): number | undefined {
  const [, hours, minutes] = PLAIN_TIME.exec(value ?? "") ?? [];
  return hours === undefined ? undefined : Number(hours) * HOUR + Number(minutes);
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function formatTime(time: number): string {
  return `${pad(Math.floor(time / HOUR))}:${pad(time % HOUR)}`;
}

export interface TimeRange {
  readonly min: number;
  readonly max: number;
}

export function timeRange(min: string | undefined, max: string | undefined): TimeRange {
  return { min: parseTime(min) ?? 0, max: parseTime(max) ?? DAY - 1 };
}

/** A `min` after `max` crosses midnight, as in a native time input. */
function inRange(time: number, { max, min }: TimeRange): boolean {
  return min <= max ? time >= min && time <= max : time >= min || time <= max;
}

/** The valid time closest to `target` in the `length` minutes from `start`. */
function nearestTime(
  target: number,
  range: TimeRange,
  start = 0,
  length = DAY,
): number | undefined {
  let nearest: number | undefined;
  for (let time = start; time < start + length; time += 1) {
    if (
      inRange(time, range) &&
      (nearest === undefined || Math.abs(time - target) < Math.abs(nearest - target))
    ) {
      nearest = time;
    }
  }
  return nearest;
}

/** The current hour, or the closest valid time. */
export function defaultTime(range: TimeRange): number {
  const now = new Date().getHours() * HOUR;
  return nearestTime(now, range) ?? now;
}

interface TimeCell {
  readonly label: string;
  /** The time it picks, or `undefined` when none is valid. */
  readonly time?: string;
  readonly selected: boolean;
}

export interface TimeColumn {
  readonly unit: "hour" | "minute" | "dayPeriod";
  readonly cells: readonly TimeCell[];
  /** The cell to scroll to and focus first. */
  readonly current: number;
}

interface TimeColumnsOptions {
  /** The time that supplies the parts a cell does not change. */
  readonly base: number;
  /** Whether `base` is the input's value. */
  readonly hasValue: boolean;
  readonly range: TimeRange;
  readonly minuteStep: number;
  readonly dayPeriods?: readonly string[];
}

/** The columns of the popup. Picking a cell keeps the other parts of the time. */
export function timeColumns(options: TimeColumnsOptions): TimeColumn[] {
  const { base, dayPeriods, hasValue, minuteStep, range } = options;
  const hourStart = base - (base % HOUR);
  const halfStart = base - (base % HALF_DAY);
  const step = minuteStep >= 1 && minuteStep <= HOUR ? Math.floor(minuteStep) : 1;

  /** Each cell stands for the `length` minutes from its start. */
  const column = (
    unit: TimeColumn["unit"],
    starts: readonly number[],
    { label, length, offset }: { label: (start: number) => string; length: number; offset: number },
  ): TimeColumn => {
    const cells = starts.map((start) => {
      const time = nearestTime(start + offset, range, start, length);
      return {
        label: label(start),
        time: time === undefined ? undefined : formatTime(time),
        selected: hasValue && base >= start && base < start + length,
      };
    });
    const current = starts.findLastIndex((start) => start <= base);
    const isValid = cells[current]?.time !== undefined;
    return {
      unit,
      cells,
      current: isValid ? current : cells.findIndex(({ time }) => time !== undefined),
    };
  };

  const hourCount = (dayPeriods === undefined ? DAY : HALF_DAY) / HOUR;
  const firstHour = dayPeriods === undefined ? 0 : halfStart;
  const columns = [
    column(
      "hour",
      Array.from({ length: hourCount }, (_, index) => firstHour + index * HOUR),
      {
        label: (start) =>
          pad(
            dayPeriods === undefined ? start / HOUR : (start % HALF_DAY) / HOUR || HALF_DAY / HOUR,
          ),
        length: HOUR,
        offset: base % HOUR,
      },
    ),
    column(
      "minute",
      Array.from({ length: Math.ceil(HOUR / step) }, (_, index) => hourStart + index * step),
      { label: (start) => pad(start % HOUR), length: 1, offset: 0 },
    ),
  ];
  if (dayPeriods !== undefined) {
    columns.push(
      column("dayPeriod", [0, HALF_DAY], {
        label: (start) => dayPeriods[start / HALF_DAY] ?? "",
        length: HALF_DAY,
        offset: base % HALF_DAY,
      }),
    );
  }
  return columns;
}
