import type { MaskitoNumberParams } from "@maskito/kit";
import type { VNode } from "@stencil/core";

import { Mixin, AttachInternals, Component, Element, Prop, State, Watch } from "@stencil/core";

import type { FormValidity } from "../shared/controllers";
import type { InputMask } from "../shared/mixins/masked-input";
import type { NumberConstraints } from "./number-mask";

import { ControllerHostMixin, FormControlMixin, ShadowStylesMixin } from "../shared/mixins";
import { MaskedInputMixin } from "../shared/mixins/masked-input";
import { createNumberMask, numberParams } from "./number-mask";
import { NumberStepper } from "./number-stepper";
import { numberInputValidity } from "./number-validity";
import { renderNumberStepper } from "./stepper-triggers";

interface NumberMask extends InputMask {
  readonly key: string;
  readonly params: MaskitoNumberParams;
}

/**
 * A number input with locale formatting, increment and decrement buttons, and
 * range and step validation. When nested in `qui-field`, it inherits the
 * field's state and label.
 */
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

  /**
   * On-screen keyboard. `numeric` also restricts the value to integers; without
   * a hint, the numeric keyboard is shown and decimals are accepted.
   */
  @Prop() inputModeHint?: "numeric" | "decimal";
  /** Locale used to format and parse. Defaults to the document or browser locale. */
  @Prop() numberLocale?: string;
  /** Amount the buttons add or remove, or `any` for arbitrary values. Defaults to `1`. */
  @Prop() step?: number | "any";
  /** Lower bound for stepping and validation. Zero or more disallows a minus. */
  @Prop() min?: number;
  /** Upper bound for stepping and validation. */
  @Prop() max?: number;

  @State() private canIncrement = true;
  @State() private canDecrement = true;

  private numberMask?: NumberMask;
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
  @Watch("inputModeHint")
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
    // Empty `lang` attributes fall through to the next candidate.
    const locale = [
      this.numberLocale,
      this.host.ownerDocument.documentElement.lang,
      typeof navigator === "undefined" ? undefined : navigator.language,
    ].find(Boolean);
    const allowNegative = this.min == null || this.min < 0;
    const decimal = this.inputModeHint !== "numeric";
    const key = JSON.stringify([locale, allowNegative, decimal]);
    if (this.numberMask?.key !== key) {
      const params = numberParams({ allowNegative, decimal, locale });
      this.numberMask = { key, params, ...createNumberMask(params) };
    }
    return this.numberMask;
  }

  protected inputValidity(invalid: boolean): FormValidity {
    return numberInputValidity(this.inputEl, {
      invalid,
      constraints: this.constraints,
      params: this.getInputMask().params,
      allowPartial: this.inputFocused,
    });
  }

  protected textChanged(): void {
    const { canDecrement, canIncrement } = this.stepper.getAvailability(this.text);
    this.canIncrement = canIncrement;
    this.canDecrement = canDecrement;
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
        inputMode: this.inputModeHint ?? "numeric",
        onFocus: this.handleFocusChange,
        onBlur: this.handleFocusChange,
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
