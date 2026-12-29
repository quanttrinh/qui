import type { ReactiveControllerHost } from "../shared/controllers";

import { ControlledControllerBase } from "../shared/controllers";
import { KeyedHostRegistry } from "../shared/helpers/keyed-host-registry";
import { RovingFocusRegistry } from "../shared/helpers/roving-focus";

/** The `qui-accordion` props the controller reads. */
export interface AccordionHost extends ReactiveControllerHost {
  readonly value?: string[];
  readonly defaultValue?: string[];
  readonly multiple: boolean;
  readonly collapsible: boolean;
  readonly disabled: boolean;
  readonly orientation: "horizontal" | "vertical";
}

/** Expanded state and keyboard navigation for `qui-accordion`; doubles as its context. */
export class AccordionController extends ControlledControllerBase<string[]> {
  readonly props: AccordionHost;
  /** Content hosts by item value. */
  readonly contents = new KeyedHostRegistry<HTMLElement>(() => {
    this.requestNotify();
  });
  /** Triggers by item value. */
  readonly triggers = new RovingFocusRegistry(() => {
    this.requestNotify();
  });

  constructor(host: AccordionHost, onChange: (value: string[]) => void) {
    super(host, {
      getValue: () => host.value,
      getDefaultValue: () => host.defaultValue,
      getFallback: () => [],
      onChange,
      copy: (value) => [...value],
    });
    this.props = host;
  }

  isExpanded(value: string): boolean {
    return this.value.includes(value);
  }

  toggle(value: string): void {
    const { collapsible, multiple } = this.props;
    const expanded = this.isExpanded(value);
    if (expanded && !multiple && !collapsible) {
      return;
    }
    const others = multiple ? this.value.filter((entry) => entry !== value) : [];
    this.commit(expanded ? others : [...others, value]);
  }

  /** Moves focus from the trigger for `value`. */
  handleKeyDown(event: KeyboardEvent, value: string): void {
    const { orientation } = this.props;
    this.triggers.fromKey(event, value, { orientation })?.control.focus();
  }

  protected override onValueChanged(): void {
    this.requestNotify();
  }
}
