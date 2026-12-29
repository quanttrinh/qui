import type { MaskitoNumberParams } from "@maskito/kit";

import type { NumberConstraints, StepAvailability } from "./number-mask";

import {
  canStepNumber,
  formatNumber,
  parseNumber,
  stepAvailability,
  stepNumber,
} from "./number-mask";

export type { NumberConstraints } from "./number-mask";

const HOLD_DELAY_MS = 400;
const HOLD_INTERVAL_MS = 80;

export interface NumberStepperOptions {
  getInput: () => HTMLInputElement | undefined;
  getConstraints: () => NumberConstraints;
  getParams: () => MaskitoNumberParams;
  getDisabled: () => boolean;
  getReadOnly: () => boolean;
}

/** Pointer-driven stepping with press-and-hold repeat. */
export class NumberStepper {
  private holdTimer?: ReturnType<typeof setTimeout>;
  private repeatTimer?: ReturnType<typeof setInterval>;

  private readonly options: NumberStepperOptions;

  constructor(options: NumberStepperOptions) {
    this.options = options;
  }

  /** Resolves both trigger states with a single value parse. */
  getAvailability(value?: string): StepAvailability {
    const currentValue = value ?? this.options.getInput()?.value ?? "";
    return stepAvailability(currentValue, this.options.getConstraints(), this.options.getParams());
  }

  /** Steps once without starting hold-to-repeat. */
  stepOnce(direction: 1 | -1): void {
    if (this.canStep(direction)) {
      this.step(direction);
    }
  }

  /** Steps once, then keeps stepping while the trigger stays pressed. */
  startHold(direction: 1 | -1): void {
    if (!this.canStep(direction)) {
      return;
    }
    this.stop();
    this.step(direction);
    this.holdTimer = setTimeout(() => {
      this.repeatTimer = setInterval(() => {
        if (!this.canStep(direction)) {
          this.stop();
          return;
        }
        this.step(direction);
      }, HOLD_INTERVAL_MS);
    }, HOLD_DELAY_MS);
  }

  /** Stops any pending or repeating step. */
  stop(): void {
    if (this.holdTimer !== undefined) {
      clearTimeout(this.holdTimer);
      this.holdTimer = undefined;
    }
    if (this.repeatTimer !== undefined) {
      clearInterval(this.repeatTimer);
      this.repeatTimer = undefined;
    }
  }

  private canStep(direction: 1 | -1): boolean {
    return (
      !this.options.getDisabled() && !this.options.getReadOnly() && this.canStepValue(direction)
    );
  }

  private canStepValue(direction: 1 | -1): boolean {
    const input = this.options.getInput();
    return canStepNumber(
      input?.value ?? "",
      direction,
      this.options.getConstraints(),
      this.options.getParams(),
    );
  }

  private step(direction: 1 | -1): void {
    const input = this.options.getInput();
    if (input === undefined) {
      return;
    }

    const params = this.options.getParams();
    const parsed = parseNumber(input.value, params);
    const next = stepNumber(
      Number.isNaN(parsed) ? 0 : parsed,
      direction,
      this.options.getConstraints(),
    );
    const value = formatNumber(next, params);
    if (value === input.value) {
      return;
    }

    input.value = value;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }
}
