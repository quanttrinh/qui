import type { ReactiveControllerHost } from "../reactive-controller";

import { ControlledControllerBase } from "../controlled-controller";

export type CheckedState = boolean | "indeterminate";

interface CheckableControllerOptions {
  getChecked: () => unknown;
  getDefaultChecked: () => unknown;
  /** A prop-level indeterminate override, used by the checkbox. */
  getIndeterminate?: () => boolean;
  /** Whether the control supports the indeterminate state. Defaults to `true`. */
  supportsIndeterminate?: boolean;
  isDisabled: () => boolean;
  isReadOnly: () => boolean;
  onChange: (checked: CheckedState) => void;
}

function normalizeChecked(value: unknown, supportsIndeterminate = true): CheckedState | undefined {
  if (value === "indeterminate") {
    return supportsIndeterminate ? "indeterminate" : undefined;
  }
  if (value === "" || value === "true" || value === true) {
    return true;
  }
  if (value === "false" || value === false) {
    return false;
  }
  return undefined;
}

export type CheckableState = "checked" | "unchecked" | "indeterminate";

/** Checked state and native input sync for checkbox and switch. */
export class CheckableController extends ControlledControllerBase<CheckedState> {
  private readonly options: CheckableControllerOptions;
  private readonly supportsIndeterminate: boolean;
  private input?: HTMLInputElement;

  constructor(host: ReactiveControllerHost, options: CheckableControllerOptions) {
    const supportsIndeterminate = options.supportsIndeterminate !== false;
    super(host, {
      getValue: (): CheckedState | undefined =>
        normalizeChecked(options.getChecked(), supportsIndeterminate),
      getDefaultValue: (): CheckedState | undefined =>
        normalizeChecked(options.getDefaultChecked(), supportsIndeterminate),
      getFallback: () => false,
      onChange: options.onChange,
    });
    this.options = options;
    this.supportsIndeterminate = supportsIndeterminate;
  }

  normalize(value: unknown): CheckedState | undefined {
    return normalizeChecked(value, this.supportsIndeterminate);
  }

  get checked(): CheckedState {
    if (this.options.getIndeterminate?.()) {
      return "indeterminate";
    }
    return this.value;
  }

  get state(): CheckableState {
    if (this.checked === "indeterminate") {
      return "indeterminate";
    }
    return this.isChecked ? "checked" : "unchecked";
  }

  get isChecked(): boolean {
    return this.checked === true;
  }

  get isIndeterminate(): boolean {
    return this.checked === "indeterminate";
  }

  hostDidRender(): void {
    this.syncInput();
  }

  setInput(input: HTMLInputElement | undefined): void {
    this.input = input;
    this.syncInput();
  }

  toggle(): void {
    const { checked } = this;
    this.setChecked(checked === "indeterminate" ? true : !checked);
  }

  setChecked(checked: CheckedState): void {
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
    const { checked } = this;
    input.checked = checked === true;
    input.indeterminate = checked === "indeterminate";
  }

  readonly handleChange = (): void => {
    if (this.options.isDisabled() || this.options.isReadOnly()) {
      this.syncInput();
      return;
    }
    this.toggle();
  };
}
