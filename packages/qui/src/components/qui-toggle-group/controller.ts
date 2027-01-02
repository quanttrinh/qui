import type { FormController, ReactiveControllerHost } from "../shared/controllers";
import type { RovingEntry } from "../shared/helpers/roving-focus";

import { ControlledControllerBase } from "../shared/controllers";
import { RovingFocusRegistry } from "../shared/helpers/roving-focus";

type ToggleGroupForm = Pick<FormController, "isDisabled" | "isInvalid" | "isReadOnly">;

export interface ToggleGroupHost extends ReactiveControllerHost {
  readonly value?: string | string[];
  readonly defaultValue?: string | string[];
  readonly multiple: boolean;
  readonly orientation: "horizontal" | "vertical";
}

/** Turns an HTML single value or a JavaScript array into a list of pressed values. */
function toggleValues(value: string | string[] | undefined): string[] | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (Array.isArray(value)) {
    return value;
  }
  return value === "" ? [] : [value];
}

/** Pressed values and keyboard navigation for `qui-toggle-group`; doubles as its context. */
export class ToggleGroupController extends ControlledControllerBase<string[]> {
  private readonly props: ToggleGroupHost;
  private readonly getForm: () => ToggleGroupForm;
  readonly inputs = new RovingFocusRegistry(() => {
    this.requestNotify();
  });

  constructor(
    host: ToggleGroupHost,
    getForm: () => ToggleGroupForm,
    onChange: (value: string[]) => void,
  ) {
    super(host, {
      getValue: () => toggleValues(host.value),
      getDefaultValue: () => toggleValues(host.defaultValue),
      getFallback: () => [],
      onChange,
      copy: (values) => [...values],
    });
    this.props = host;
    this.getForm = getForm;
  }

  /** Effective group state, including any surrounding field. */
  get form(): ToggleGroupForm {
    return this.getForm();
  }

  isPressed(value: string): boolean {
    return this.value.includes(value);
  }

  toggle(value: string): void {
    if (this.form.isDisabled || this.form.isReadOnly) {
      return;
    }
    const current = this.value;
    const pressed = current.includes(value);
    let next: string[];
    if (this.props.multiple) {
      next = pressed ? current.filter((entry) => entry !== value) : [...current, value];
    } else {
      if (pressed) {
        return;
      }
      next = [value];
    }
    this.commit(next);
  }

  /** Moves selection for arrow keys in single mode. */
  private select(value: string): void {
    if (this.props.multiple || this.form.isDisabled || this.form.isReadOnly) {
      return;
    }
    if (!this.isPressed(value)) {
      this.commit([value]);
    }
  }

  /** The toggle that Tab, field labels, and validation focus. */
  tabStop(): RovingEntry["control"] | undefined {
    return this.inputs.tabStop(this.value[0])?.control;
  }

  handleKeyDown(event: KeyboardEvent, value: string): void {
    const next = this.inputs.fromKey(event, value, {
      orientation: this.props.orientation,
      loop: true,
    });
    if (next !== undefined) {
      next.control.focus();
      this.select(next.value);
    }
  }

  protected override onValueChanged(): void {
    this.requestNotify();
  }
}
