import type { VNode } from "@stencil/core";

import { h } from "@stencil/core";

import type { CalendarFormat, CalendarView, DateRange } from "./calendar";

import { dataAttr } from "../shared/helpers/aria/attr";
import { ChevronLeftIcon, ChevronRightIcon, ExpandMoreIcon } from "../shared/helpers/icons";
import { addMonths, monthWeeks, overlaps, yearMonths } from "./calendar";
import { styles } from "./styles";

interface CalendarViewProps {
  /** Names the calendar when it is not in a field. */
  readonly label: string;
  readonly calendarRef: (element?: HTMLElement) => void;
  readonly view: CalendarView;
  /** The date that has keyboard focus and decides which page is shown. */
  readonly cursor: string;
  readonly selected: string;
  readonly today: string;
  readonly range: DateRange;
  readonly format: CalendarFormat;
  readonly onKeyDown: (event: KeyboardEvent) => void;
  readonly onFocusOut: (event: FocusEvent) => void;
  readonly onToggleView: () => void;
  // These read the date from the pressed button's `value`, so one stable listener serves every button.
  /** Shows another page without moving focus. */
  readonly onPage: (event: MouseEvent) => void;
  readonly onPickDay: (event: MouseEvent) => void;
  readonly onPickMonth: (event: MouseEvent) => void;
}

function renderPageButton(props: CalendarViewProps, direction: 1 | -1): VNode {
  const { cursor, format, onPage, range, view } = props;
  const target = addMonths(cursor, view === "days" ? direction : direction * 12);
  const page = target.slice(0, view === "days" ? 7 : 4);
  const disabled = cursor.startsWith(page) || !overlaps(page, range);
  const Icon = direction > 0 ? ChevronRightIcon : ChevronLeftIcon;
  return (
    <button
      type="button"
      part={direction > 0 ? "next-trigger" : "previous-trigger"}
      // Named after the page it shows, which `Intl` can translate.
      aria-label={view === "days" ? format.month(target) : page}
      // Keeps focus at the end of the range, where `disabled` would drop it.
      aria-disabled={disabled ? "true" : undefined}
      class={styles.pageButton}
      value={disabled ? cursor : target}
      onClick={onPage}
    >
      <Icon class={styles.icon} />
    </button>
  );
}

/** A day, or a month in the months view. */
function renderCell(props: CalendarViewProps, date: string): VNode {
  const { cursor, format, onPickDay, onPickMonth, range, selected, today, view } = props;
  const isDay = view === "days";
  const unit = isDay ? date : date.slice(0, 7);
  // Days of the neighboring months are only there to complete the weeks.
  const isOutside = isDay && !date.startsWith(cursor.slice(0, 7));
  const isSelected = !isOutside && selected.startsWith(unit);
  const isCursor = date === cursor;
  return (
    <div role="gridcell" aria-selected={isSelected ? "true" : undefined}>
      <button
        type="button"
        part={isDay ? "day" : "month"}
        value={date}
        aria-label={isDay ? format.day(date) : format.month(date)}
        aria-current={!isOutside && today.startsWith(unit) ? "date" : undefined}
        data-selected={dataAttr(isSelected)}
        data-cursor={dataAttr(isCursor)}
        autofocus={isDay && isCursor}
        tabIndex={isCursor ? 0 : -1}
        disabled={isOutside || !overlaps(unit, range)}
        class={isDay ? styles.day : styles.month}
        onClick={isDay ? onPickDay : onPickMonth}
      >
        {isDay ? Number(date.slice(8)) : format.monthName(date)}
      </button>
    </div>
  );
}

function renderDays(props: CalendarViewProps): VNode[] {
  const { cursor, format } = props;
  return [
    <div role="row" class={styles.week}>
      {format.weekdays.map(({ long, short }) => (
        <span role="columnheader" aria-label={long} class={styles.weekday}>
          {short}
        </span>
      ))}
    </div>,
    ...monthWeeks(cursor, format.firstDay).map((week) => (
      <div role="row" class={styles.week}>
        {week.map((day) =>
          day === undefined ? <span aria-hidden="true" /> : renderCell(props, day),
        )}
      </div>
    )),
  ];
}

function renderMonths(props: CalendarViewProps): VNode[] {
  return yearMonths(props.cursor).map((months) => (
    <div role="row" class={styles.months}>
      {months.map((month) => renderCell(props, month))}
    </div>
  ));
}

/** Renders the calendar: a page of days, or the months of a year to jump between. */
export function renderCalendar(props: CalendarViewProps): VNode {
  const {
    calendarRef,
    cursor,
    format,
    label,
    onFocusOut,
    onKeyDown,
    onPickDay,
    onToggleView,
    range,
    today,
    view,
  } = props;
  const months = view === "months";
  return (
    <div
      ref={calendarRef}
      role="dialog"
      aria-label={label}
      part="calendar"
      class={styles.calendar}
      onFocusout={onFocusOut}
    >
      <div class={styles.header}>
        <button
          type="button"
          part="view-trigger"
          aria-expanded={months ? "true" : "false"}
          class={styles.title}
          onClick={onToggleView}
        >
          <span aria-live="polite">{months ? cursor.slice(0, 4) : format.month(cursor)}</span>
          <ExpandMoreIcon class={styles.titleIcon} />
        </button>
        {renderPageButton(props, -1)}
        {renderPageButton(props, 1)}
      </div>
      <div
        key={view}
        role="grid"
        tabIndex={-1}
        aria-label={months ? cursor.slice(0, 4) : format.month(cursor)}
        class={styles.grid}
        onKeyDown={onKeyDown}
      >
        {months ? renderMonths(props) : renderDays(props)}
      </div>
      <div class={styles.footer}>
        <button
          type="button"
          part="today-trigger"
          disabled={!overlaps(today, range)}
          class={styles.textButton}
          value={today}
          onClick={onPickDay}
        >
          {format.today}
        </button>
      </div>
    </div>
  );
}
