import type { MaskitoNumberParams } from "@maskito/kit";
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

import type { FormValidity } from "../shared/controllers";
import type { FormattedValueDetails, InputMask } from "../shared/mixins/masked-input";
import type { NumberConstraints } from "./number-mask";

import { nativeControlValidity } from "../shared/controllers";
import { hostLocale } from "../shared/helpers/locale";
import { ControllerHostMixin, FormControlMixin, ShadowStylesMixin } from "../shared/mixins";
import { MaskedInputMixin } from "../shared/mixins/masked-input";
import { createNumberMask, numberParams } from "./number-mask";
import { NumberStepper } from "./number-stepper";
import { plainNumberValidity } from "./number-validity";
import { renderNumberStepper } from "./stepper-triggers";

interface NumberMask extends InputMask {
  readonly key: string;
  readonly params: MaskitoNumberParams;
}

/** A number input with locale formatting, step buttons, and range and step validation. */
@Component({
  tag: "qui-number-input",
  encapsulation: { type: "shadow" },
})
export class QuiNumberInput extends Mixin(
  ShadowStylesMixin,
  MaskedInputMixin,
  ControllerHostMixin,
  FormControlMixin,
) {
  @Element() host!: HTMLQuiNumberInputElement;
  @AttachInternals() internals!: ElementInternals;

  /** Allows only whole numbers. */
  @Prop() integer = false;
  /** Shows the number without thousands separators, for years and codes. */
  @Prop() noGrouping = false;
  /** Locale used to format and parse. Defaults to the document or browser locale. */
  @Prop() numberLocale?: string;
  /** Amount the buttons and arrow keys add or remove, or `any` for arbitrary values. Defaults to `1`. */
  @Prop() step?: number | "any";
  /** Lower bound for stepping and validation. Zero or more disallows a minus. */
  @Prop() min?: number;
  /** Upper bound for stepping and validation. */
  @Prop() max?: number;

  /** Emitted after every edit. */
  @Event({ eventName: "valuechange" }) valueChange!: EventEmitter<FormattedValueDetails>;

  @State() private canIncrement = true;
  @State() private canDecrement = true;

  private numberMask?: NumberMask;
  /** Never shown: the browser checks the number with it, and words the message. */
  private plainInput?: HTMLInputElement;
  private inputFocused = false;
  private readonly stepper = new NumberStepper({
    getInput: () => this.inputEl,
    getConstraints: () => this.constraints,
    getParams: () => this.getInputMask().params,
    isEnabled: () => this.isEditable,
  });

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.stepper.stop();
  }

  @Watch("numberLocale")
  @Watch("integer")
  @Watch("noGrouping")
  @Watch("min")
  syncMask(): void {
    this.reformat();
  }

  @Watch("min")
  @Watch("max")
  @Watch("step")
  syncConstraints(): void {
    this.form.sync();
    this.textChanged();
  }

  protected getInputMask(): NumberMask {
    const locale = hostLocale(this.host, this.numberLocale);
    const allowNegative = this.min == null || this.min < 0;
    const decimal = !this.integer;
    const grouping = !this.noGrouping;
    const key = JSON.stringify([locale, allowNegative, decimal, grouping]);
    if (this.numberMask?.key !== key) {
      const params = numberParams({ allowNegative, decimal, grouping, locale });
      this.numberMask = { key, params, ...createNumberMask(params) };
    }
    return this.numberMask;
  }

  protected emitValue(formattedValue: string, value: string): void {
    this.valueChange.emit({ value, formattedValue });
  }

  protected inputValidity(): FormValidity {
    const { inputEl, text } = this;
    if (inputEl === undefined || !inputEl.validity.valid || text === "") {
      return nativeControlValidity(inputEl);
    }
    const value = this.getInputMask().unmask(text);
    if (value === "" && this.inputFocused) {
      return { flags: {} };
    }
    this.plainInput ??= this.host.ownerDocument.createElement("input");
    const { constraints } = this;
    return { ...plainNumberValidity(this.plainInput, { constraints, value }), element: inputEl };
  }

  protected textChanged(): void {
    const { canDecrement, canIncrement } = this.stepper.getAvailability(this.text);
    this.canIncrement = canIncrement;
    this.canDecrement = canDecrement;
    this.describeValue();
  }

  /** Tells screen readers the number, as a native number input does. Typing does not render. */
  private describeValue(): void {
    const { inputEl, text } = this;
    if (inputEl !== undefined) {
      const value = this.getInputMask().unmask(text);
      inputEl.ariaValueNow = value === "" ? null : value;
      inputEl.ariaValueText = value === "" ? null : text;
    }
  }

  private get constraints(): NumberConstraints {
    // Attributes arrive as strings because `step` also accepts `any`.
    const step = Number(this.step);
    return {
      min: this.min,
      max: this.max,
      step: Number.isFinite(step) && step > 0 ? step : undefined,
    };
  }

  private readonly handleFocusChange = (event: FocusEvent): void => {
    this.inputFocused = event.type === "focus";
    this.form.sync();
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    const { altKey, ctrlKey, key, metaKey, shiftKey } = event;
    if (altKey || ctrlKey || metaKey || shiftKey || !this.isEditable) {
      return;
    }
    if (key === "ArrowUp" || key === "ArrowDown") {
      event.preventDefault();
      this.stepper.stepOnce(key === "ArrowUp" ? 1 : -1);
    }
  };

  private readonly handleStartHold = (direction: 1 | -1): void => {
    this.stepper.startHold(direction);
  };

  private readonly handleStopHold = (): void => {
    this.stepper.stop();
  };

  private readonly handleStep = (direction: 1 | -1): void => {
    this.stepper.stepOnce(direction);
  };

  render(): VNode {
    return this.renderField(
      {
        type: "text",
        role: "spinbutton",
        "aria-valuemin": this.min,
        "aria-valuemax": this.max,
        inputMode: this.integer ? "numeric" : "decimal",
        onFocus: this.handleFocusChange,
        onBlur: this.handleFocusChange,
        onKeyDown: this.handleKeyDown,
      },
      renderNumberStepper({
        canIncrement: this.isEditable && this.canIncrement,
        canDecrement: this.isEditable && this.canDecrement,
        onStartHold: this.handleStartHold,
        onStopHold: this.handleStopHold,
        onStep: this.handleStep,
      }),
    );
  }
}
