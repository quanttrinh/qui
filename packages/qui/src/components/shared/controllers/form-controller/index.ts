import { Build } from "@stencil/core";

import type { FieldApi } from "../../helpers/field/context";
import type { FieldControlHandle } from "../../helpers/field/control";
import type { ReactiveControllerHost } from "../reactive-controller";

import { ariaAttr } from "../../helpers/aria/attr";
import { shallowEqual } from "../../helpers/equality";
import { fieldContext } from "../../helpers/field/context";
import { ContextPartController } from "../context-part-controller";
import { ReactiveControllerBase } from "../reactive-controller";

export interface FormValidity {
  flags: ValidityStateFlags;
  message?: string;
  element?: HTMLElement;
}

interface NativeControlProps {
  disabled: boolean;
  required: boolean;
  "aria-invalid"?: "true";
}

/** An author-set `invalid` wins. Otherwise the native control's validity and localized message apply. */
export function nativeControlValidity(
  element: HTMLInputElement | HTMLTextAreaElement | undefined,
  invalid: boolean,
): FormValidity {
  if (element === undefined) {
    return { flags: {} };
  }
  if (invalid) {
    return { flags: { customError: true }, message: "Invalid value", element };
  }
  const { validity } = element;
  return validity.valid
    ? { flags: {} }
    : { flags: validity, message: element.validationMessage, element };
}

/** The current form value and its focusable validation anchor. */
interface FormState {
  /** Submit every value as a separate entry. Defaults to `false`. */
  multiple?: boolean;
  values: readonly string[];
  validationElement?: HTMLElement | undefined;
}

/** Field-resolved control state passed to custom validity builders. */
interface ResolvedFormState {
  required: boolean;
  invalid: boolean;
}

/** The props every form-associated component exposes to its controller. */
export interface FormControlHost extends ReactiveControllerHost {
  readonly internals: ElementInternals;
  readonly name?: string;
  readonly disabled: boolean;
  readonly readOnly: boolean;
  readonly required: boolean;
  readonly invalid: boolean;
}

export interface FormControllerOptions {
  /** The internal focusable control that field labels focus or click. */
  control?: FieldControlHandle;
  state: () => FormState;
  /** Resolved field flags for custom validity builders. */
  validity?: (state: ResolvedFormState, form: FormState) => FormValidity;
  onReset: () => void;
  onRestore: (values: readonly string[]) => void;
  /** Called when field/disabled state changes, e.g. to notify child context. */
  onChange?: () => void;
}

/** Reads the JSON values array written by `setFormValue()`. */
function parseRestoredValues(state: string | File | FormData | null): string[] | undefined {
  if (typeof state !== "string") {
    return undefined;
  }
  try {
    const value: unknown = JSON.parse(state);
    return Array.isArray(value) ? value.map(String) : undefined;
  } catch {
    return undefined;
  }
}

function resolveFormValue(name: string | undefined, state: FormState): string | FormData | null {
  if (state.multiple !== true) {
    return state.values[0] ?? null;
  }
  const data = new FormData();
  if (name !== undefined) {
    for (const value of state.values) {
      data.append(name, value);
    }
  }
  return data;
}

function defaultValidity(state: ResolvedFormState, form: FormState): FormValidity {
  if (state.invalid) {
    return {
      flags: { customError: true },
      message: "Invalid value",
      element: form.validationElement,
    };
  }
  if (state.required && form.values.length === 0) {
    return {
      flags: { valueMissing: true },
      message: "Please select an option.",
      element: form.validationElement,
    };
  }
  return { flags: {} };
}

/** `qui-field` integration, form value, validity, reset, and restore for every form control. */
export class FormController extends ReactiveControllerBase<FormControlHost> {
  private readonly options: FormControllerOptions;
  private readonly fieldPart: ContextPartController<FieldApi>;
  private unregisterControl?: () => void;
  private formDisabled = false;
  private appliedValueKey?: readonly (string | boolean | undefined)[];

  constructor(host: FormControlHost, options: FormControllerOptions) {
    super(host);
    this.options = options;
    this.fieldPart = new ContextPartController<FieldApi>(host, {
      context: fieldContext,
      setup: () => {
        this.registerControl();
        this.sync();
        return () => {
          this.unregisterControl?.();
          this.unregisterControl = undefined;
          // The control outlived its field, so its own props apply again.
          if (this.hostElement.isConnected) {
            this.changed();
          }
        };
      },
      update: () => {
        this.changed();
      },
    });
  }

  get fieldApi(): FieldApi | undefined {
    return this.fieldPart.context;
  }

  get isDisabled(): boolean {
    return this.formDisabled || (this.fieldApi?.state.disabled ?? this.host.disabled);
  }

  get isReadOnly(): boolean {
    return this.fieldApi?.state.readOnly ?? this.host.readOnly;
  }

  get isRequired(): boolean {
    return this.fieldApi?.state.required ?? this.host.required;
  }

  get isInvalid(): boolean {
    return this.fieldApi?.state.invalid ?? this.host.invalid;
  }

  /** `readOnly` is left to text controls, because HTML does not allow it on checkboxes. */
  get controlProps(): NativeControlProps {
    return {
      disabled: this.isDisabled,
      required: this.isRequired,
      "aria-invalid": ariaAttr(this.isInvalid),
    };
  }

  setDisabled(disabled: boolean): void {
    this.formDisabled = disabled;
    this.options.onChange?.();
    this.requestUpdate();
    this.sync();
  }

  reset(): void {
    this.options.onReset();
    this.sync();
  }

  restore(state: string | File | FormData | null): void {
    const values = parseRestoredValues(state);
    if (values === undefined) {
      return;
    }
    this.options.onRestore(values);
    this.sync();
  }

  sync(): void {
    if (Build.isServer) {
      return;
    }
    const disabled = this.isDisabled;
    const resolved: ResolvedFormState = {
      required: this.isRequired,
      invalid: this.isInvalid,
    };
    const form = this.options.state();
    const { internals, name } = this.host;
    const valueKey = [disabled, name, form.multiple, ...form.values] as const;

    if (!shallowEqual(this.appliedValueKey, valueKey)) {
      const value = disabled ? null : resolveFormValue(name, form);
      // JSON keeps empty and missing values distinct, e.g. for unchecked checkboxes.
      internals.setFormValue(value, JSON.stringify(form.values));
      this.appliedValueKey = valueKey;
    }

    // Applied on every sync, so late anchors and native validity stay current.
    const validity = disabled
      ? { flags: {} }
      : (this.options.validity?.(resolved, form) ?? defaultValidity(resolved, form));
    internals.setValidity(validity.flags, validity.message, validity.element);
  }

  hostDidRender(): void {
    this.sync();
  }

  private changed(): void {
    this.sync();
    this.options.onChange?.();
    this.requestUpdate();
  }

  private registerControl(): void {
    this.unregisterControl?.();
    this.unregisterControl = undefined;
    const field = this.fieldApi;
    const { control } = this.options;
    if (field !== undefined && control !== undefined) {
      this.unregisterControl = field.registerControl(control);
    }
  }
}
