import type { MaskitoPreprocessor } from "@maskito/core";

import { maskitoChangeEventPlugin, maskitoTransform } from "@maskito/core";
import { maskitoTime, maskitoWithTimeDefaults } from "@maskito/kit";

import type { PickerMask } from "../shared/mixins/picker-input";

import { perLocale } from "../shared/helpers/locale";
import { formatTime, parseTime } from "./time";

/** Typed text such as `02:30 PM`, `14 h 30` or `14.30`. */
const MASKED_TIME = /^(\d{2})\D+(\d{2})\s*(\D*)$/u;
const NO_BREAK_SPACE = "\u00A0";
const HALF_DAY = 12;

const timeDefaults = new Map<string, ReturnType<typeof maskitoWithTimeDefaults>>();

export interface TimeMask extends PickerMask {
  /** The text that marks morning and afternoon, or `undefined` with a 24-hour clock. */
  readonly dayPeriods?: readonly [string, string];
}

/** Maskito's time mask in the locale's format, with `HH:mm` as the plain value. */
export function createTimeMask(locale: string): TimeMask {
  const defaults = perLocale(timeDefaults, locale, () =>
    maskitoWithTimeDefaults({ mode: "HH:MM", locale }),
  );
  const { separators } = defaults;
  const [separator = ":"] = separators;
  const [am, pm] = defaults.dayPeriod;
  // Maskito needs markers of equal length, which Malay and Amharic do not have.
  const markers = am.length === pm.length ? ([am, pm] as const) : (["AM", "PM"] as const);
  const dayPeriods = am === "" || pm === "" ? undefined : markers;

  /** Turns `HH:mm` into the shown format, and leaves other text alone. */
  const display = (value: string): string => {
    const time = parseTime(value);
    if (time === undefined) {
      return value;
    }
    const [hours = "", minutes = ""] = formatTime(time).split(":");
    if (dayPeriods === undefined) {
      return `${hours}${separator}${minutes}`;
    }
    const hour = String(Number(hours) % HALF_DAY || HALF_DAY).padStart(2, "0");
    const marker = dayPeriods[Number(hours) < HALF_DAY ? 0 : 1];
    return `${hour}${separator}${minutes}${NO_BREAK_SPACE}${marker}`;
  };

  const unmask = (masked: string): string => {
    const [, hours, minutes, marker = ""] = MASKED_TIME.exec(masked) ?? [];
    if (hours === undefined || dayPeriods === undefined) {
      return hours === undefined ? "" : `${hours}:${minutes}`;
    }
    const half = dayPeriods.indexOf(marker);
    const hour = (Number(hours) % HALF_DAY) + half * HALF_DAY;
    return half < 0 ? "" : `${String(hour).padStart(2, "0")}:${minutes}`;
  };

  // Pasted times arrive as `HH:mm`. Typed text is left alone, since `02:30` still needs its marker.
  const acceptPlain: MaskitoPreprocessor = ({ data, elementState }) => ({
    data: display(data),
    elementState,
  });

  const mask = maskitoTime({
    mode: "HH:MM",
    separators,
    dayPeriod: dayPeriods === undefined ? ["", ""] : [...dayPeriods],
    // Lets the arrow keys change the part under the caret, like a native time input.
    step: 1,
  });
  const options = {
    ...mask,
    preprocessors: [acceptPlain, ...mask.preprocessors],
    plugins: [...mask.plugins, maskitoChangeEventPlugin()],
  };

  return {
    locale,
    dayPeriods,
    placeholder: [
      "hh",
      separator,
      "mm",
      ...(dayPeriods ? [NO_BREAK_SPACE, dayPeriods[0]] : []),
    ].join(""),
    options,
    format: (value) => {
      const masked = maskitoTransform(display(value), options);
      return { masked, canonical: unmask(masked) };
    },
    unmask,
    submit: unmask,
  };
}
