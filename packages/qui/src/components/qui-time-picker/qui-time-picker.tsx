import type { EventEmitter, VNode } from "@stencil/core";

import {
  Mixin,
  AttachInternals,
  Component,
  Element,
  Event,
  Prop,
  State,
  Watch,
} from "@stencil/core";

import type { FormattedValueDetails } from "../shared/mixins/masked-input";
import type { TimeColumn } from "./time";
import type { TimeCursor } from "./time-columns";
import type { TimeMask } from "./time-mask";

import { ScheduleIcon } from "../shared/helpers/icons";
import { ControllerHostMixin, FormControlMixin, ShadowStylesMixin } from "../shared/mixins";
import { MaskedInputMixin } from "../shared/mixins/masked-input";
import { PickerInputMixin } from "../shared/mixins/picker-input";
import { defaultTime, parseTime, timeColumns, timeRange } from "./time";
import { markScrollEnds, renderTimeColumns, timeFieldNames } from "./time-columns";
import { createTimeMask } from "./time-mask";

/** Where each key moves among the enabled cells of a column. */
const CELL_MOVES: Record<string, (index: number, last: number) => number> = {
  ArrowUp: (index) => Math.max(index - 1, 0),
  ArrowDown: (index, last) => Math.min(index + 1, last),
  Home: () => 0,
  End: (_, last) => last,
};

const COLUMN_MOVES: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };

/** A time input to type in, with a mask in the locale's format, or to pick from columns. */
@Component({
  tag: "qui-time-picker",
  encapsulation: { type: "shadow" },
})
export class QuiTimePicker extends Mixin(
  ShadowStylesMixin,
  PickerInputMixin,
  MaskedInputMixin,
  ControllerHostMixin,
  FormControlMixin,
) {
  @Element() host!: HTMLQuiTimePickerElement;
  @AttachInternals() internals!: ElementInternals;

  /** Locale that sets a 12-hour or 24-hour clock. Defaults to the document or browser locale. */
  @Prop() timeLocale?: string;
  /** Earliest valid time, as `HH:mm`. */
  @Prop() min?: string;
  /** Latest valid time, as `HH:mm`. A `max` before `min` crosses midnight. */
  @Prop() max?: string;
  /** Minutes between the choices in the popup. Any minute can be typed. */
  @Prop() minuteStep = 5;

  /** Emitted after every edit or pick. */
  @Event({ eventName: "valuechange" }) valueChange!: EventEmitter<FormattedValueDetails>;

  /** The cell that has keyboard focus in the popup. */
  @State() private cursor?: TimeCursor;

  protected readonly pickerType = "time";
  private timeMask?: TimeMask;
  /** Supplies the missing parts while the input has no complete time. */
  private fallback = 0;
  private needsScroll = false;

  @Watch("timeLocale")
  syncMask(): void {
    this.reformat();
  }

  protected getInputMask(): TimeMask {
    const locale = this.resolveLocale(this.timeLocale);
    if (this.timeMask?.locale !== locale) {
      this.timeMask = createTimeMask(locale);
    }
    return this.timeMask;
  }

  protected emitValue(formattedValue: string, value: string): void {
    this.valueChange.emit({ value, formattedValue });
  }

  protected prepareOpen(): void {
    this.cursor = undefined;
    this.fallback = defaultTime(timeRange(this.min, this.max));
    this.needsScroll = true;
  }

  private get columns(): TimeColumn[] {
    const time = parseTime(this.picked);
    return timeColumns({
      base: time ?? this.fallback,
      hasValue: time !== undefined,
      range: timeRange(this.min, this.max),
      minuteStep: this.minuteStep,
      dayPeriods: this.getInputMask().dayPeriods,
    });
  }

  private readonly handleFocusIn = ({ currentTarget, target }: FocusEvent): void => {
    if (!(currentTarget instanceof HTMLElement) || !(target instanceof HTMLButtonElement)) {
      return;
    }
    const lists = Array.from(currentTarget.querySelectorAll('[role="listbox"]'));
    // The popup has a size by now, because it is shown before it gets focus.
    if (this.needsScroll) {
      this.needsScroll = false;
      for (const list of lists) {
        // The chosen row comes second, so the rows around it show too.
        const rows = Array.from(list.querySelectorAll<HTMLElement>('[role="option"]'));
        const row = rows[Math.max(rows.findIndex(({ tabIndex }) => tabIndex === 0) - 1, 0)];
        // The browser rounds both offsets the same way, so the first row gives exactly zero.
        list.scrollTop = row.offsetTop - rows[0].offsetTop;
        markScrollEnds(list);
      }
    }
    // The popup opens on this cell, so it needs no second render.
    if (this.cursor === undefined && target.tabIndex === 0) {
      return;
    }
    const column = this.columns[lists.findIndex((list) => list.contains(target))];
    if (column !== undefined && target.parentElement !== null) {
      const index = Array.from(target.parentElement.children).indexOf(target);
      this.cursor = { unit: column.unit, index };
    }
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    const { altKey, ctrlKey, currentTarget: list, key, metaKey, target } = event;
    if (altKey || ctrlKey || metaKey) {
      return;
    }
    if (!(list instanceof HTMLElement) || !(target instanceof HTMLButtonElement)) {
      return;
    }
    if (Object.hasOwn(CELL_MOVES, key)) {
      event.preventDefault();
      const cells = Array.from(list.querySelectorAll<HTMLElement>("button:enabled"));
      const index = CELL_MOVES[key]?.(cells.indexOf(target), cells.length - 1);
      cells[index ?? 0]?.focus();
    } else if (Object.hasOwn(COLUMN_MOVES, key)) {
      event.preventDefault();
      // Morning and afternoon come first in right-to-left pages.
      const lists = Array.from(
        this.host.shadowRoot?.querySelectorAll('[role="listbox"]') ?? [],
      ).toSorted((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
      const next = lists[lists.indexOf(list) + (COLUMN_MOVES[key] ?? 0)];
      next?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
    }
  };

  private readonly handlePick = ({ currentTarget }: MouseEvent): void => {
    if (currentTarget instanceof HTMLButtonElement) {
      this.pick(currentTarget.value);
      // Typing never renders, so show the new selection.
      this.requestUpdate();
    }
  };

  render(): VNode {
    const { dayPeriods, locale } = this.getInputMask();
    const label = timeFieldNames(locale).of("hour") ?? "";
    return this.renderPicker({
      label,
      icon: ScheduleIcon,
      // Number keypads cannot type AM or PM.
      inputMode: dayPeriods === undefined ? "numeric" : "text",
      popup: (popupRef) =>
        renderTimeColumns({
          label,
          popupRef,
          locale,
          columns: this.columns,
          cursor: this.cursor,
          onFocusIn: this.handleFocusIn,
          onFocusOut: this.handleFocusOut,
          onKeyDown: this.handleKeyDown,
          onPick: this.handlePick,
        }),
    });
  }
}
