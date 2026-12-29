import type { EventEmitter, VNode } from "@stencil/core";

import {
  Mixin,
  AttachInternals,
  Component,
  Element,
  Event,
  h,
  Host,
  Method,
  Prop,
  Watch,
} from "@stencil/core";

import { css } from "#styled-system/css";

import { ContextProviderController, FormController } from "../shared/controllers";
import { applyFieldAria } from "../shared/helpers/field";
import {
  ContextProviderMixin,
  ControllerHostMixin,
  FormControlMixin,
  ShadowStylesMixin,
} from "../shared/mixins";
import { radioGroupContext } from "./context";
import { RadioGroupController } from "./controller";

const styles = {
  host: css({ display: "block" }),
  root: css({
    pos: "relative",
    display: "flex",
    flexDir: "column",
    gap: "2",
    "&[aria-orientation=horizontal]": { flexDir: "row" },
  }),
};

/**
 * MD3 radio group. Compose with `qui-radio` children.
 *
 * @slot - `qui-radio` items.
 */
@Component({
  tag: "qui-radio-group",
  encapsulation: { type: "shadow" },
})
export class QuiRadioGroup extends Mixin(
  ShadowStylesMixin,
  ControllerHostMixin,
  FormControlMixin,
  ContextProviderMixin,
) {
  @Element() host!: HTMLQuiRadioGroupElement;
  @AttachInternals() internals!: ElementInternals;

  /** The controlled selected value. */
  @Prop() value?: string;
  /** The initial selected value for an uncontrolled group. */
  @Prop() defaultValue?: string;
  /** The form field name for the group. */
  @Prop({ reflect: true }) name?: string;
  /** Disables the whole group. */
  @Prop() disabled = false;
  /** Marks the whole group invalid. */
  @Prop() invalid = false;
  /** Marks the whole group required. */
  @Prop() required = false;
  /** Makes the whole group read-only. */
  @Prop() readOnly = false;
  /** Layout orientation. */
  @Prop() orientation: "horizontal" | "vertical" = "vertical";

  /** Emitted whenever the selected value changes. */
  @Event({ eventName: "valuechange" }) valueChange!: EventEmitter<{ value: string | undefined }>;

  private rootEl?: HTMLDivElement;
  private readonly controller: RadioGroupController = new RadioGroupController(
    this,
    () => this.form,
    (value) => {
      this.valueChange.emit({ value });
      this.form.sync();
    },
  );
  private readonly provider = new ContextProviderController(
    this,
    radioGroupContext,
    () => this.controller,
  );
  protected readonly form: FormController = new FormController(this, {
    control: {
      focus: (options): void => {
        this.controller.tabStop()?.focus(options);
      },
    },
    state: () => {
      const { value } = this.controller;
      return {
        values: value === undefined ? [] : [value],
        validationElement: this.validationElement(),
      };
    },
    onReset: (): void => {
      this.controller.reset();
    },
    onRestore: (values): void => {
      this.controller.restore(values.at(0));
    },
    onChange: (): void => {
      this.provider.notify();
    },
  });

  protected onRequestUpdate(): void {
    // Registered or disabled radios can move the validation anchor.
    this.form.sync();
    this.provider.notify();
  }

  componentDidRender(): void {
    super.componentDidRender();
    applyFieldAria(this.rootEl, this.form.fieldApi);
  }

  /** Focuses the selected radio, or the first enabled radio as a fallback. */
  @Method()
  async focusControl(options?: FocusOptions): Promise<void> {
    await Promise.resolve();
    this.controller.tabStop()?.focus(options);
  }

  /** Returns the current selected value, including uncontrolled changes. */
  @Method()
  async getValue(): Promise<string | undefined> {
    return this.controller.value;
  }

  // Every prop read by the root template must be listed here.
  @Watch("disabled")
  @Watch("invalid")
  @Watch("required")
  @Watch("readOnly")
  @Watch("orientation")
  renderRoot(): void {
    this.requestUpdate();
  }

  // `name` reflects through `@Prop({ reflect: true })`, which v5 writes immediately.
  @Watch("value")
  @Watch("name")
  syncContext(): void {
    this.form.sync();
    this.provider.notify();
  }

  /** Anchor validation on a focusable radio so `reportValidity()` can focus it. */
  private validationElement(): HTMLElement | undefined {
    return this.controller.tabStop() ?? this.rootEl;
  }

  render(): VNode {
    return (
      <Host class={styles.host}>
        <div
          ref={(el) => {
            this.rootEl = el;
          }}
          role="radiogroup"
          tabIndex={-1}
          aria-required={this.form.isRequired ? "true" : undefined}
          aria-invalid={this.form.isInvalid ? "true" : undefined}
          aria-disabled={this.form.isDisabled ? "true" : undefined}
          aria-readonly={this.form.isReadOnly ? "true" : undefined}
          aria-orientation={this.orientation}
          class={styles.root}
          part="root"
        >
          <slot />
        </div>
      </Host>
    );
  }
}
