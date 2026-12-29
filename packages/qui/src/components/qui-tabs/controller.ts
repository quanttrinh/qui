import type { ReactiveControllerHost } from "../shared/controllers";
import type { RovingEntry } from "../shared/helpers/roving-focus";

import { ControlledControllerBase } from "../shared/controllers";
import { KeyedHostRegistry } from "../shared/helpers/keyed-host-registry";
import { RovingFocusRegistry } from "../shared/helpers/roving-focus";

export type TabsVariant = "primary" | "secondary";

/** The `qui-tabs` props the controller reads. */
export interface TabsHost extends ReactiveControllerHost {
  readonly value?: string;
  readonly defaultValue?: string;
  readonly orientation: "horizontal" | "vertical";
  readonly variant: TabsVariant;
  readonly activationMode: "manual" | "automatic";
  readonly loopFocus?: boolean;
  readonly deselectable: boolean;
}

/** Selection and keyboard navigation for `qui-tabs`; doubles as its context. */
export class TabsController extends ControlledControllerBase<string | undefined> {
  /** The `qui-tabs` props, for parts that style themselves from them. */
  readonly props: TabsHost;
  /** Panel hosts by tab value. */
  readonly panels = new KeyedHostRegistry<HTMLElement>(() => {
    this.requestNotify();
  });
  /** Triggers by tab value. */
  readonly triggers = new RovingFocusRegistry(() => {
    this.requestNotify();
  });

  constructor(host: TabsHost, onChange: (value: string | undefined) => void) {
    super(host, {
      getValue: () => host.value,
      getDefaultValue: () => host.defaultValue,
      getFallback: () => undefined,
      onChange,
    });
    this.props = host;
  }

  isSelected(value: string): boolean {
    return this.value === value;
  }

  select(value: string): void {
    if (!this.isSelected(value)) {
      this.commit(value);
    } else if (this.props.deselectable) {
      this.commit(undefined);
    }
  }

  /** Moves focus from the trigger for `value`, selecting in automatic mode. */
  handleKeyDown(event: KeyboardEvent, value: string): void {
    const { activationMode, loopFocus, orientation } = this.props;
    const next: RovingEntry | undefined = this.triggers.fromKey(event, value, {
      orientation,
      loop: loopFocus !== false,
    });
    next?.control.focus();
    if (next !== undefined && activationMode === "automatic" && !this.isSelected(next.value)) {
      this.select(next.value);
    }
  }

  protected override onValueChanged(): void {
    this.requestNotify();
  }
}
