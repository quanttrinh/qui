import type { ReactiveControllerHost } from "../reactive-controller";

import { ControlledControllerBase } from "../controlled-controller";

interface CheckableControllerOptions {
  getChecked: () => boolean | undefined;
  getDefaultChecked: () => boolean;
  /** Shows the indeterminate state instead of the checked one, for the checkbox. */
  getIndeterminate?: () => boolean;
  isDisabled: () => boolean;
  isReadOnly: () => boolean;
  onChange: (checked: boolean) => void;
}

export type CheckableState = "checked" | "unchecked" | "indeterminate";

/** Checked state and native input sync for checkbox and switch. */
export class CheckableController extends ControlledControllerBase<boolean> {
  private readonly options: CheckableControllerOptions;
  private input?: HTMLInputElement;

  constructor(host: ReactiveControllerHost, options: CheckableControllerOptions) {
    super(host, {
      getValue: options.getChecked,
      // Without a default, a form reset returns to `checked`.
      getDefaultValue: () => options.getDefaultChecked() || undefined,
      getFallback: () => false,
      onChange: options.onChange,
    });
    this.options = options;
  }

  get state(): CheckableState {
    if (this.isIndeterminate) {
      return "indeterminate";
    }
    return this.isChecked ? "checked" : "unchecked";
  }

  get isChecked(): boolean {
    return this.value && !this.isIndeterminate;
  }

  get isIndeterminate(): boolean {
    return this.options.getIndeterminate?.() === true;
  }

  hostDidRender(): void {
    this.syncInput();
  }

  setInput(input: HTMLInputElement | undefined): void {
    this.input = input;
    this.syncInput();
  }

  toggle(): void {
    this.setChecked(!this.isChecked);
  }

  setChecked(checked: boolean): void {
    if (this.options.isDisabled() || this.options.isReadOnly()) {
      this.syncInput();
      return;
    }
    this.commit(checked);
  }

  syncInput(): void {
    const { input } = this;
    if (input === undefined) {
      return;
    }
    input.checked = this.isChecked;
    input.indeterminate = this.isIndeterminate;
  }

  readonly handleChange = (): void => {
    if (this.options.isDisabled() || this.options.isReadOnly()) {
      this.syncInput();
      return;
    }
    this.toggle();
  };
}
