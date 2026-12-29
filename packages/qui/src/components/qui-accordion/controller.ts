import type { ReactiveControllerHost } from "../shared/controllers";
import type { TriggerRegistration } from "../shared/helpers/roving-focus";

import { ControlledControllerBase } from "../shared/controllers";
import { FocusState } from "../shared/helpers/focus-state";
import { KeyedHostRegistry } from "../shared/helpers/keyed-host-registry";
import { moveIndex, RovingFocusRegistry } from "../shared/helpers/roving-focus";

interface AccordionControllerOptions {
  getValue: () => string[] | undefined;
  getDefaultValue: () => string[] | undefined;
  getMultiple: () => boolean;
  getCollapsible: () => boolean;
  onChange: (value: string[]) => void;
}

/** Expanded and focused state for `qui-accordion`. */
export class AccordionController extends ControlledControllerBase<string[]> {
  private readonly options: AccordionControllerOptions;
  /** Content hosts by item value. */
  readonly contents: KeyedHostRegistry<HTMLElement>;
  /** Trigger buttons by item value, in document order. */
  readonly triggers: RovingFocusRegistry<TriggerRegistration>;
  private readonly focusState = new FocusState();

  constructor(host: ReactiveControllerHost, options: AccordionControllerOptions) {
    super(host, {
      getValue: options.getValue,
      getDefaultValue: options.getDefaultValue,
      getFallback: () => [],
      onChange: options.onChange,
      copy: (value: string[]) => [...value],
    });
    this.options = options;
    const onChange = (): void => {
      this.requestNotify();
    };
    this.contents = new KeyedHostRegistry({ onChange });
    this.triggers = new RovingFocusRegistry({ onChange });
  }

  get focusedValue(): string | undefined {
    return this.focusState.focusedValue;
  }

  toggle(value: string): void {
    const expanded = this.value.includes(value);
    if (expanded && !this.options.getMultiple() && !this.options.getCollapsible()) {
      return;
    }
    if (expanded) {
      this.commit(this.options.getMultiple() ? this.value.filter((entry) => entry !== value) : []);
      return;
    }
    this.commit(this.options.getMultiple() ? [...this.value, value] : [value]);
  }

  focus(value: string): void {
    if (this.focusState.focus(value)) {
      this.requestNotify();
    }
  }

  blur(): void {
    if (this.focusState.blur()) {
      this.requestNotify();
    }
  }

  protected override onValueChanged(): void {
    this.requestNotify();
  }

  move(fromValue: string, delta: 1 | -1): void {
    const triggers = this.triggers.enabled();
    const index = triggers.findIndex((trigger) => trigger.value === fromValue);
    if (index === -1) {
      return;
    }
    const next = moveIndex(triggers, index, { delta });
    if (next !== undefined) {
      triggers[next]?.trigger.focus();
    }
  }

  edge(edge: "first" | "last"): void {
    this.triggers.edge(edge)?.trigger.focus();
  }
}
