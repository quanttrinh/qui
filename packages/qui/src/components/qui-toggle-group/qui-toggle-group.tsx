import type { EventEmitter, VNode } from "@stencil/core";

import {
  AttachInternals,
  Component,
  Element,
  Event,
  h,
  Host,
  Method,
  Mixin,
  Prop,
  Watch,
} from "@stencil/core";

import { ContextProviderController, FormController } from "../shared/controllers";
import { dataAttr } from "../shared/helpers/aria/attr";
import { focusElement } from "../shared/helpers/dom/focus";
import { applyFieldAria } from "../shared/helpers/field";
import {
  ContextProviderMixin,
  ControllerHostMixin,
  FormControlMixin,
  ShadowStylesMixin,
} from "../shared/mixins";
import { toggleGroupContext } from "./context";
import { ToggleGroupController } from "./controller";
import { styles } from "./styles";

/** A group of toggle buttons with single or multiple selection. */
@Component({
  tag: "qui-toggle-group",
  encapsulation: { type: "shadow" },
})
export class QuiToggleGroup extends Mixin(
  ShadowStylesMixin,
  ControllerHostMixin,
  FormControlMixin,
  ContextProviderMixin,
) {
  @Element() host!: HTMLQuiToggleGroupElement;
  @AttachInternals() internals!: ElementInternals;

  /** The controlled pressed values. */
  @Prop() value?: string | string[];
  /** The initial pressed values for an uncontrolled group. */
  @Prop() defaultValue?: string | string[];
  /** Allows more than one toggle to be pressed. */
  @Prop() multiple = false;
  /** Layout orientation. */
  @Prop() orientation: "horizontal" | "vertical" = "horizontal";
  /** Disables the whole group. */
  @Prop({ reflect: true }) disabled = false;
  /** Marks the whole group invalid. */
  @Prop() invalid = false;
  /** Marks the whole group required. */
  @Prop() required = false;
  /** Makes the whole group read-only. */
  @Prop() readOnly = false;
  /** Accessible name for the group. */
  @Prop() accessibleLabel?: string;

  /** Emitted whenever the pressed values change. */
  @Event({ eventName: "valuechange" }) valueChange!: EventEmitter<{ value: string[] }>;

  private rootEl?: HTMLElement;
  private readonly controller: ToggleGroupController = new ToggleGroupController(
    this,
    () => this.form,
    (value) => {
      this.valueChange.emit({ value: [...value] });
      this.form.sync();
    },
  );
  private readonly provider = new ContextProviderController(
    this,
    toggleGroupContext,
    () => this.controller,
  );
  protected readonly form: FormController = new FormController(this, {
    native: "radio",
    control: {
      focus: (options): void => {
        this.controller.tabStop()?.focus(options);
      },
    },
    state: () => {
      const values = [...this.controller.value];
      return {
        multiple: true,
        values,
        validationElement: this.validationElement(),
      };
    },
    onReset: (): void => {
      this.controller.reset();
    },
    onRestore: (values): void => {
      this.controller.restore([...values]);
    },
    onChange: (): void => {
      this.provider.notify();
    },
  });

  protected onRequestUpdate(): void {
    this.form.sync();
    this.provider.notify();
  }

  componentDidRender(): void {
    super.componentDidRender();
    applyFieldAria(this.rootEl, this.form.fieldApi);
  }

  /** Focuses the pressed toggle, or the first enabled toggle as a fallback. */
  @Method()
  async focusControl(options?: FocusOptions): Promise<void> {
    await focusElement(this.host, () => this.controller.tabStop(), options);
  }

  /** Returns the current pressed values, including uncontrolled changes. */
  @Method()
  async getValue(): Promise<string[]> {
    return [...this.controller.value];
  }

  @Watch("value")
  @Watch("defaultValue")
  @Watch("multiple")
  syncContext(): void {
    this.form.sync();
    this.provider.notify();
    this.requestUpdate();
  }

  // Every prop read by the root template must be listed here.
  @Watch("disabled")
  @Watch("invalid")
  @Watch("required")
  @Watch("readOnly")
  @Watch("orientation")
  renderRoot(): void {
    this.form.sync();
    this.provider.notify();
    this.requestUpdate();
  }

  /** Anchor validation on a focusable toggle so `reportValidity()` can focus it. */
  private validationElement(): HTMLElement | undefined {
    return this.controller.tabStop() ?? this.rootEl;
  }

  render(): VNode {
    const label = this.accessibleLabel === "" ? undefined : this.accessibleLabel;
    return (
      <Host class={styles.host}>
        <div
          ref={(el) => {
            this.rootEl = el ?? undefined;
          }}
          role="group"
          aria-label={label}
          aria-disabled={this.disabled || this.form.isDisabled ? "true" : undefined}
          data-orientation={this.orientation}
          data-disabled={dataAttr(this.disabled || this.form.isDisabled)}
          data-invalid={dataAttr(this.invalid || this.form.isInvalid)}
          data-readonly={dataAttr(this.readOnly || this.form.isReadOnly)}
          class={styles.root}
          part="root"
        >
          <slot />
        </div>
      </Host>
    );
  }
}
