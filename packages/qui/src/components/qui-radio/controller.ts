import type { FormController, ReactiveControllerHost } from "../shared/controllers";
import type { RovingEntry } from "../shared/helpers/roving-focus";

import { ControlledControllerBase } from "../shared/controllers";
import { RovingFocusRegistry } from "../shared/helpers/roving-focus";

/** The group form state radios inherit. */
type RadioGroupForm = Pick<FormController, "isDisabled" | "isInvalid" | "isReadOnly">;

/** The `qui-radio-group` props the controller reads. */
export interface RadioGroupHost extends ReactiveControllerHost {
  readonly value?: string;
  readonly defaultValue?: string;
}

/** Selection and keyboard navigation for `qui-radio-group`; doubles as its context. */
export class RadioGroupController extends ControlledControllerBase<string | undefined> {
  private readonly getForm: () => RadioGroupForm;
  /** Radio inputs by value. */
  readonly inputs = new RovingFocusRegistry(() => {
    this.requestNotify();
  });

  constructor(
    host: RadioGroupHost,
    getForm: () => RadioGroupForm,
    onChange: (value: string | undefined) => void,
  ) {
    super(host, {
      getValue: () => host.value,
      getDefaultValue: () => host.defaultValue,
      getFallback: () => undefined,
      onChange,
    });
    this.getForm = getForm;
  }

  /** Effective group state, including any surrounding field. */
  get form(): RadioGroupForm {
    return this.getForm();
  }

  isSelected(value: string): boolean {
    return this.value === value;
  }

  select(value: string): void {
    if (!this.form.isDisabled && !this.form.isReadOnly && !this.isSelected(value)) {
      this.commit(value);
    }
  }

  /** The radio that Tab, field labels, and validation focus. */
  tabStop(): RovingEntry["control"] | undefined {
    return this.inputs.tabStop(this.value)?.control;
  }

  /**
   * Moves focus and selection from the radio for `value`. Native grouping
   * does not cross shadow roots, so the group provides it.
   */
  handleKeyDown(event: KeyboardEvent, value: string): void {
    const next = this.inputs.fromKey(event, value, { loop: true });
    if (next !== undefined) {
      next.control.focus();
      this.select(next.value);
    }
  }

  protected override onValueChanged(): void {
    this.requestNotify();
  }
}
