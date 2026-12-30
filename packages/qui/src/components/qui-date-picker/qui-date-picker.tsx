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

import type { PopoverDismissEvent } from "../qui-popover/qui-popover";
import type { FormValidity } from "../shared/controllers";
import type { FormattedValueDetails } from "../shared/mixins/masked-input";
import type { CalendarFormat, CalendarView, DateRange } from "./calendar";
import type { DateMask } from "./date-mask";

import { nativeControlValidity } from "../shared/controllers";
import { setAriaLabelledBy } from "../shared/helpers/aria/aria";
import { editText } from "../shared/helpers/dom/edit";
import { CalendarIcon } from "../shared/helpers/icons";
import { hostLocale, validLocale } from "../shared/helpers/locale";
import { ControllerHostMixin, FormControlMixin, ShadowStylesMixin } from "../shared/mixins";
import { MaskedInputMixin } from "../shared/mixins/masked-input";
import { styles as fieldStyles } from "../shared/mixins/masked-input/styles";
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

  @State() private open = false;
  @State() private view: CalendarView = "days";
  /** The date that has keyboard focus in the calendar. */
  @State() private cursor = "";

  private dateMask?: DateMask;
  private format?: CalendarFormat & { locale: string; preferred?: number };
  private triggerEl?: HTMLButtonElement;
  /** Null once the calendar is closed. */
  private calendarEl?: HTMLElement | null;
  /** Never shown: the browser checks the date with it, and words the message. */
  private plainInput?: HTMLInputElement;
  private inputFocused = false;
  private focusCursor = false;

  componentDidRender(): void {
    super.componentDidRender();
    // The field's label also names the button and the calendar.
    const label = this.form.fieldApi?.parts("label").slice(0, 1) ?? [];
    for (const element of [this.triggerEl, this.calendarEl]) {
      if (element != null) {
        setAriaLabelledBy(element, label);
      }
    }
    if (this.focusCursor) {
      this.focusCursor = false;
      this.host.shadowRoot?.querySelector<HTMLElement>("[data-cursor]")?.focus();
    }
  }

  @Watch("dateLocale")
  syncMask(): void {
    this.reformat();
  }

  protected getInputMask(): DateMask {
    const locale =
      validLocale(hostLocale(this.host, this.dateLocale)) ??
      Intl.DateTimeFormat().resolvedOptions().locale;
    if (this.dateMask?.locale !== locale) {
      this.dateMask = createDateMask(locale);
    }
    return this.dateMask;
  }

  protected emitValue(formattedValue: string, value: string): void {
    this.valueChange.emit({ value, formattedValue });
  }

  protected inputValidity(): FormValidity {
    const { inputEl, text } = this;
    const native = nativeControlValidity(inputEl);
    if (inputEl === undefined || !inputEl.validity.valid || text === "") {
      return native;
    }
    const date = this.date;
    if (date === "" && this.inputFocused) {
      return native;
    }
    this.plainInput ??= this.host.ownerDocument.createElement("input");
    this.plainInput.type = "date";
    this.plainInput.min = this.min ?? "";
    this.plainInput.max = this.max ?? "";
    this.plainInput.required = true;
    this.plainInput.value = date;
    const flags = date === "" ? { badInput: true } : undefined;
    return { ...nativeControlValidity(this.plainInput, flags), element: inputEl };
  }

  /** The complete date as `yyyy-mm-dd`, or an empty string. */
  private get date(): string {
    return this.getInputMask().unmask(this.text);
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

  private close(restoreFocus: boolean): void {
    if (restoreFocus) {
      this.triggerEl?.focus();
    }
    this.open = false;
  }

  private readonly handleFocusChange = (event: FocusEvent): void => {
    this.inputFocused = event.type === "focus";
    this.form.sync();
  };

  private readonly handleTriggerClick = (): void => {
    if (this.open) {
      this.close(false);
      return;
    }
    this.view = "days";
    this.cursor = clampDate(this.date === "" ? today() : this.date, this.range);
    this.open = true;
  };

  private readonly handleDismiss = (event: CustomEvent<PopoverDismissEvent>): void => {
    this.close(event.detail.reason === "escape");
  };

  /** Closes when Tab leaves the calendar. The button closes it by itself. */
  private readonly handleFocusOut = (event: FocusEvent): void => {
    const { currentTarget, relatedTarget } = event;
    if (
      currentTarget instanceof Node &&
      relatedTarget instanceof Node &&
      relatedTarget !== this.triggerEl &&
      !currentTarget.contains(relatedTarget)
    ) {
      this.close(false);
    }
  };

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
    if (this.inputEl !== undefined) {
      editText(this.inputEl, this.getInputMask().format(pressedDate(event)).masked);
    }
    this.close(true);
  };

  render(): VNode {
    const label = this.calendarFormat.dayName;
    const { open } = this;
    return this.renderField(
      {
        type: "text",
        inputMode: "numeric",
        placeholder: this.placeholder ?? this.getInputMask().placeholder,
        onFocus: this.handleFocusChange,
        onBlur: this.handleFocusChange,
      },
      [
        <button
          key="trigger"
          ref={(element) => {
            this.triggerEl = element;
          }}
          type="button"
          part="picker-trigger"
          aria-label={label}
          aria-haspopup="dialog"
          aria-expanded={open ? "true" : "false"}
          class={fieldStyles.trigger}
          disabled={!this.isEditable}
          onClick={this.handleTriggerClick}
        >
          <CalendarIcon class={fieldStyles.triggerIcon} />
        </button>,
        <qui-popover
          key="popover"
          open={open}
          placement="bottom-end"
          offset={5}
          onDismiss={this.handleDismiss}
        >
          {open &&
            renderCalendar({
              label,
              calendarRef: (element) => {
                this.calendarEl = element;
              },
              view: this.view,
              cursor: this.cursor,
              selected: this.date,
              today: today(),
              range: this.range,
              format: this.calendarFormat,
              onKeyDown: this.handleCalendarKeyDown,
              onFocusOut: this.handleFocusOut,
              onPage: this.handlePage,
              onToggleView: this.handleToggleView,
              onPickDay: this.handlePickDay,
              onPickMonth: this.handlePickMonth,
            })}
        </qui-popover>,
      ],
    );
  }
}
