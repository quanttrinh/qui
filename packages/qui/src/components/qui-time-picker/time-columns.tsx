import type { VNode } from "@stencil/core";

import { h } from "@stencil/core";

import type { TimeColumn } from "./time";

import { dataAttr } from "../shared/helpers/aria/attr";
import { perLocale } from "../shared/helpers/locale";
import { styles } from "./styles";

/** The cell that has keyboard focus. */
export interface TimeCursor {
  readonly unit: TimeColumn["unit"];
  readonly index: number;
}

interface TimeColumnsProps {
  /** Names the popup when it is not in a field. */
  readonly label: string;
  readonly popupRef: (element?: HTMLElement) => void;
  readonly locale: string;
  readonly columns: readonly TimeColumn[];
  readonly cursor?: TimeCursor;
  readonly onFocusIn: (event: FocusEvent) => void;
  readonly onFocusOut: (event: FocusEvent) => void;
  readonly onKeyDown: (event: KeyboardEvent) => void;
  /** Reads the time from the pressed button's `value`, so one listener serves every button. */
  readonly onPick: (event: MouseEvent) => void;
}

const PARTS = { hour: "hour", minute: "minute", dayPeriod: "day-period" } as const;

const fieldNames = new Map<string, Intl.DisplayNames>();

/** The words for the parts of a time, such as "hour". */
export function timeFieldNames(locale: string): Intl.DisplayNames {
  return perLocale(
    fieldNames,
    locale,
    () => new Intl.DisplayNames(locale, { type: "dateTimeField" }),
  );
}

/** Renders the popup: a scrolling list for each part of the time. */
export function renderTimeColumns(props: TimeColumnsProps): VNode {
  const { columns, cursor, label, locale, onFocusIn, onFocusOut, onKeyDown, onPick, popupRef } =
    props;
  const names = timeFieldNames(locale);
  return (
    <div
      ref={popupRef}
      role="dialog"
      aria-label={label}
      part="times"
      class={styles.times}
      onFocusin={onFocusIn}
      onFocusout={onFocusOut}
    >
      {columns.map(({ cells, current, unit }) => {
        const tabStop = cursor?.unit === unit ? cursor.index : current;
        return (
          <div
            key={unit}
            role="listbox"
            // Browsers put scrollers in the tab order without this.
            tabIndex={-1}
            aria-label={names.of(unit)}
            data-day-period={dataAttr(unit === "dayPeriod")}
            class={styles.column}
            onKeyDown={onKeyDown}
          >
            {cells.map(({ label: text, selected, time }, index) => (
              <button
                key={text}
                type="button"
                role="option"
                part={PARTS[unit]}
                value={time}
                aria-selected={selected ? "true" : "false"}
                data-selected={dataAttr(selected)}
                autofocus={unit === "hour" && index === tabStop}
                tabIndex={index === tabStop ? 0 : -1}
                disabled={time === undefined}
                class={styles.cell}
                onClick={onPick}
              >
                {text}
              </button>
            ))}
          </div>
        );
      })}
    </div>
  );
}
