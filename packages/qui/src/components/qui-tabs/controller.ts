import type { ReactiveControllerHost } from "../shared/controllers";
import type { TriggerRegistration } from "../shared/helpers/roving-focus";

import { ControlledControllerBase } from "../shared/controllers";
import { FocusState } from "../shared/helpers/focus-state";
import { KeyedHostRegistry } from "../shared/helpers/keyed-host-registry";
import { moveIndex, RovingFocusRegistry } from "../shared/helpers/roving-focus";

interface TabsControllerOptions {
  getValue: () => string | undefined;
  getDefaultValue: () => string | undefined;
  getActivationMode: () => "manual" | "automatic";
  getLoopFocus: () => boolean;
  getDeselectable: () => boolean;
  onChange: (value: string | undefined) => void;
}

/** Selection and keyboard navigation for `qui-tabs`. */
export class TabsController extends ControlledControllerBase<string | undefined> {
  private readonly options: TabsControllerOptions;
  /** Panel hosts by tab value. */
  readonly panels: KeyedHostRegistry<HTMLElement>;
  /** Trigger buttons by tab value, in document order. */
  readonly triggers: RovingFocusRegistry<TriggerRegistration>;
  private list?: HTMLElement;
  private readonly focusState = new FocusState();

  constructor(host: ReactiveControllerHost, options: TabsControllerOptions) {
    super(host, {
      getValue: options.getValue,
      getDefaultValue: options.getDefaultValue,
      getFallback: () => undefined,
      onChange: options.onChange,
    });
    this.options = options;
    const onChange = (): void => {
      this.requestNotify();
    };
    this.panels = new KeyedHostRegistry({ onChange });
    this.triggers = new RovingFocusRegistry({ onChange });
  }

  get focusedValue(): string | undefined {
    return this.focusState.focusedValue;
  }

  get hasFocus(): boolean {
    return this.focusState.hasFocus;
  }

  hostWillLoad(): void {
    super.hostWillLoad();
    this.focusState.reset(this.initialValue);
  }

  /** The registered list host. */
  get listHost(): HTMLElement | undefined {
    return this.list;
  }

  /** Registers the tab list host. Returns an unregister function. */
  registerList(host: HTMLElement): () => void {
    this.list = host;
    this.requestNotify();
    return () => {
      if (this.list === host) {
        this.list = undefined;
        this.requestNotify();
      }
    };
  }

  select(value: string): void {
    const selected = this.value;
    const next = this.options.getDeselectable() && selected === value ? undefined : value;
    const focusChanged = this.focusState.focus(value, true);
    if (next !== selected) {
      this.commit(next);
      return;
    }
    if (focusChanged) {
      // The root template shows focus-within, so keep rendering for it.
      this.requestUpdate();
    }
  }

  focus(value: string): void {
    if (this.focusState.focus(value, true)) {
      this.requestUpdate();
    }
  }

  blur(): void {
    if (this.focusState.blur()) {
      this.requestUpdate();
    }
  }

  protected override onValueChanged(): void {
    this.requestUpdate();
  }

  move(delta: 1 | -1): void {
    const triggers = this.triggers.enabled();
    if (triggers.length === 0) {
      return;
    }
    const current = this.focusedValue ?? this.value;
    const index = triggers.findIndex((trigger) => trigger.value === current);
    const next = moveIndex(triggers, index, {
      delta,
      loop: this.options.getLoopFocus(),
    });
    if (next === undefined) {
      return;
    }
    const trigger = triggers[next];
    this.activate(trigger.trigger, trigger.value);
  }

  edge(edge: "first" | "last"): void {
    const trigger = this.triggers.edge(edge);
    if (trigger !== undefined) {
      this.activate(trigger.trigger, trigger.value);
    }
  }

  private activate(trigger: HTMLButtonElement, value: string): void {
    trigger.focus();
    if (this.options.getActivationMode() === "automatic") {
      this.select(value);
      return;
    }
    this.focus(value);
  }
}
