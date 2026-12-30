import type { EventEmitter, VNode } from "@stencil/core";

import {
  Mixin,
  AttachInternals,
  Component,
  Element,
  Event,
  h,
  Prop,
  State,
  Watch,
} from "@stencil/core";

import type { FormattedValueDetails } from "../shared/mixins/masked-input";
import type { PickerMask } from "../shared/mixins/picker-input";
import type { CalendarFormat, CalendarView, DateRange } from "./calendar";

import { CalendarIcon } from "../shared/helpers/icons";
import { ControllerHostMixin, FormControlMixin, ShadowStylesMixin } from "../shared/mixins";
import { MaskedInputMixin } from "../shared/mixins/masked-input";
import { PickerInputMixin } from "../shared/mixins/picker-input";
import { calendarFormat, clampDate, dateRange, moveCursor, today } from "./calendar";
import { renderCalendar } from "./calendar-view";
import { createDateMask } from "./date-mask";

function pressedDate({ currentTarget }: MouseEvent): string {
  return currentTarget instanceof HTMLButtonElement ? currentTarget.value : "";
}

/** A date input to type in, with a mask in the locale's order, or to pick from a calendar. */
@Component({
  tag: "qui-date-picker",
  encapsulation: { type: "shadow" },
})
export class QuiDatePicker extends Mixin(
  ShadowStylesMixin,
  PickerInputMixin,
  MaskedInputMixin,
  ControllerHostMixin,
  FormControlMixin,
) {
  @Element() host!: HTMLQuiDatePickerElement;
  @AttachInternals() internals!: ElementInternals;

  /** Locale that sets the order of day, month and year. Defaults to the document or browser locale. */
  @Prop() dateLocale?: string;
  /** Earliest valid date, as `yyyy-mm-dd`. */
  @Prop() min?: string;
  /** Latest valid date, as `yyyy-mm-dd`. */
  @Prop() max?: string;
  /** First day of the week in the calendar, from 0 (Sunday) to 6. Defaults to the locale's. */
  @Prop() firstDayOfWeek?: number;

  /** Emitted after every edit or pick. */
  @Event({ eventName: "valuechange" }) valueChange!: EventEmitter<FormattedValueDetails>;

  @State() private view: CalendarView = "days";
  /** The date that has keyboard focus in the calendar. */
  @State() private cursor = "";

  protected readonly pickerType = "date";
  private dateMask?: PickerMask;
  private format?: CalendarFormat & { locale: string; preferred?: number };
  private focusCursor = false;

  componentDidRender(): void {
    super.componentDidRender();
    if (this.focusCursor) {
      this.focusCursor = false;
      this.host.shadowRoot?.querySelector<HTMLElement>("[data-cursor]")?.focus();
    }
  }

  @Watch("dateLocale")
  syncMask(): void {
    this.reformat();
  }

  protected getInputMask(): PickerMask {
    const locale = this.resolveLocale(this.dateLocale);
    if (this.dateMask?.locale !== locale) {
      this.dateMask = createDateMask(locale);
    }
    return this.dateMask;
  }

  private get range(): DateRange {
    return dateRange(this.min, this.max);
  }

  private get calendarFormat(): CalendarFormat {
    const { locale } = this.getInputMask();
    const preferred = this.firstDayOfWeek;
    if (this.format?.locale !== locale || this.format.preferred !== preferred) {
      this.format = { locale, preferred, ...calendarFormat(locale, preferred) };
    }
    return this.format;
  }

  protected emitValue(formattedValue: string, value: string): void {
    this.valueChange.emit({ value, formattedValue });
  }

  protected prepareOpen(): void {
    this.view = "days";
    this.cursor = clampDate(this.picked === "" ? today() : this.picked, this.range);
  }

  private readonly handleCalendarKeyDown = (event: KeyboardEvent): void => {
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const next = moveCursor(
      this.cursor,
      { key: event.key, shift: event.shiftKey, rtl: this.host.matches(":dir(rtl)") },
      { firstDay: this.calendarFormat.firstDay, view: this.view },
    );
    if (next !== undefined) {
      event.preventDefault();
      this.moveTo(next);
    }
  };

  private moveTo(date: string): void {
    this.cursor = clampDate(date, this.range);
    this.focusCursor = true;
  }

  private readonly handlePage = (event: MouseEvent): void => {
    this.cursor = clampDate(pressedDate(event), this.range);
  };

  private readonly handleToggleView = (): void => {
    this.view = this.view === "days" ? "months" : "days";
  };

  private readonly handlePickMonth = (event: MouseEvent): void => {
    this.view = "days";
    this.moveTo(pressedDate(event));
  };

  private readonly handlePickDay = (event: MouseEvent): void => {
    this.pick(pressedDate(event));
    this.close(true);
  };

  render(): VNode {
    const label = this.calendarFormat.dayName;
    return this.renderPicker({
      label,
      icon: CalendarIcon,
      inputMode: "numeric",
      popup: (calendarRef) =>
        renderCalendar({
          label,
          calendarRef,
          view: this.view,
          cursor: this.cursor,
          selected: this.picked,
          today: today(),
          range: this.range,
          format: this.calendarFormat,
          onKeyDown: this.handleCalendarKeyDown,
          onFocusOut: this.handleFocusOut,
          onPage: this.handlePage,
          onToggleView: this.handleToggleView,
          onPickDay: this.handlePickDay,
          onPickMonth: this.handlePickMonth,
        }),
    });
  }
}
