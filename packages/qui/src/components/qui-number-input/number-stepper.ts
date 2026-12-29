import type { MaskitoNumberParams } from "@maskito/kit";

import type { NumberConstraints, StepAvailability } from "./number-mask";

import { formatNumber, parseNumber, stepAvailability, stepNumber } from "./number-mask";

const HOLD_DELAY_MS = 400;
const HOLD_INTERVAL_MS = 80;

export interface NumberStepperOptions {
  getInput: () => HTMLInputElement | undefined;
  getConstraints: () => NumberConstraints;
  getParams: () => MaskitoNumberParams;
  /** Whether the control is editable. */
  isEnabled: () => boolean;
}

/** Pointer-driven stepping with press-and-hold repeat. */
export class NumberStepper {
  private timer?: ReturnType<typeof setTimeout>;
  private readonly options: NumberStepperOptions;

  constructor(options: NumberStepperOptions) {
    this.options = options;
  }

  /** Which directions `value` can still move in. */
  getAvailability(value: string): StepAvailability {
    return stepAvailability(value, this.options.getConstraints(), this.options.getParams());
  }

  /** Steps once if allowed, and returns whether it was. */
  stepOnce(direction: 1 | -1): boolean {
    const input = this.options.getInput();
    if (input === undefined || !this.options.isEnabled()) {
      return false;
    }
    const { canDecrement, canIncrement } = this.getAvailability(input.value);
    if (!(direction > 0 ? canIncrement : canDecrement)) {
      return false;
    }

    const params = this.options.getParams();
    const parsed = parseNumber(input.value, params);
    const current = Number.isNaN(parsed) ? 0 : parsed;
    const value = formatNumber(
      stepNumber(current, direction, this.options.getConstraints()),
      params,
    );
    if (value !== input.value) {
      input.value = value;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }
    return true;
  }

  /** Steps once, then keeps stepping while the trigger stays pressed. */
  startHold(direction: 1 | -1): void {
    this.stop();
    this.repeat(direction, HOLD_DELAY_MS);
  }

  /** Stops any pending or repeating step. */
  stop(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
  }

  private repeat(direction: 1 | -1, delay: number): void {
    if (this.stepOnce(direction)) {
      this.timer = setTimeout(() => {
        this.repeat(direction, HOLD_INTERVAL_MS);
      }, delay);
    }
  }
}
