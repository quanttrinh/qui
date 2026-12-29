import type { MixedInCtor } from "@stencil/core";

import { Method, Prop, Watch } from "@stencil/core";

import type { CheckableController, CheckedState, NativeControlProps } from "../../controllers";
import type { ControllerHostMixinInstance } from "../controller-host";

import { FormController, nativeControlValidity } from "../../controllers";
import { dataAttr } from "../../helpers/aria/attr";
import { focusElement } from "../../helpers/dom/focus";
import { nextId } from "../../helpers/dom/id";
import { applyFieldAria, createFieldControl } from "../../helpers/field";

export interface CheckableControlMixinInstance {
  disabled: boolean;
  invalid: boolean;
  required: boolean;
  readOnly: boolean;
  name?: string;
  value?: string;
  label?: string;
  readonly form: FormController;
  inputEl?: HTMLInputElement;
  labelEl?: HTMLElement;
  /** The value submitted while checked. */
  readonly submitValue: string;
  readonly labelId: string;
  readonly inputId: string;
  /** Field-provided input props, or the standalone equivalents. */
  readonly inputProps: NativeControlProps;
  /** `data-*` state shared by every rendered part. */
  readonly stateAttrs: Record<string, string | undefined>;
  focusControl(options?: FocusOptions): Promise<void>;
}

/** Members the mixin reads from the component it is composed into. */
interface CheckableControlBase extends ControllerHostMixinInstance {
  internals: ElementInternals;
  /** The `data-scope` of the component's parts, such as `checkbox`. */
  readonly scope: string;
  /** Writes a reset or restored state back to the component's `checked` prop. */
  applyChecked(checked: CheckedState): void;
}

/**
 * Props, form integration, field ARIA, and ids shared by `qui-checkbox` and
 * `qui-switch`. The component owns its `checked` props, change event,
 * `CheckableController`, and template.
 *
 * Compose it outside `ControllerHostMixin` so its `componentDidRender` runs
 * after the controllers:
 *
 * ```ts
 * class MyToggle extends Mixin(ShadowStylesMixin, CheckableControlMixin, ControllerHostMixin, FormControlMixin) {}
 * ```
 */
const CheckableControlMixin = (Base: MixedInCtor): MixedInCtor<CheckableControlMixinInstance> => {
  // The component supplies these members; `Mixin()` only passes a plain base.
  const ComponentBase = Base as MixedInCtor<CheckableControlBase>;
  class CheckableControl extends ComponentBase {
    /** Disables the control. */
    @Prop() disabled = false;
    /** Marks the control invalid. */
    @Prop() invalid = false;
    /** Marks the control required. */
    @Prop() required = false;
    /** Makes the control read-only. */
    @Prop() readOnly = false;
    /** The form field name. */
    @Prop({ reflect: true }) name?: string;
    /** The form field value. */
    @Prop() value?: string;
    /** Plain-text label fallback when no slot content is supplied. */
    @Prop() label?: string;

    declare protected readonly checkable: CheckableController;
    inputEl?: HTMLInputElement;
    labelEl?: HTMLElement;
    private generatedId?: string;

    readonly form = new FormController(this, {
      control: createFieldControl(() => this.inputEl, { activateOnLabel: true }),
      state: () => ({
        values: this.checkable.isChecked ? [this.submitValue] : [],
        validationElement: this.inputEl,
      }),
      validity: ({ invalid }) => nativeControlValidity(this.inputEl, invalid),
      onReset: (): void => {
        this.applyChecked(this.checkable.initialChecked);
        this.checkable.reset();
      },
      onRestore: (values): void => {
        // Restore state is the controller's values array.
        const checked = values.includes(this.submitValue);
        this.applyChecked(checked);
        this.checkable.restore(checked);
      },
    });

    componentDidRender(): void {
      super.componentDidRender();
      applyFieldAria(this.inputEl, this.form.fieldApi, {
        labelledBy: this.labelEl === undefined ? [] : [this.labelEl],
      });
    }

    /** Moves focus to the internal native input. */
    @Method()
    async focusControl(options?: FocusOptions): Promise<void> {
      await focusElement(this.inputEl, options);
    }

    @Watch("checked")
    @Watch("disabled")
    @Watch("invalid")
    @Watch("required")
    @Watch("readOnly")
    @Watch("name")
    @Watch("value")
    syncForm(): void {
      this.form.sync();
    }

    get submitValue(): string {
      return this.value ?? "on";
    }

    get labelId(): string {
      return `${this.baseId}:label`;
    }

    get inputId(): string {
      return this.form.fieldApi?.ids.control ?? `${this.baseId}:input`;
    }

    private get baseId(): string {
      const { id, localName } = this.hostElement;
      this.generatedId ??= nextId(localName);
      // Ids are scoped to the shadow root, so the host id cannot collide.
      return id || this.generatedId;
    }

    get inputProps(): NativeControlProps {
      return this.form.controlProps(this.scope, this.inputId);
    }

    get stateAttrs(): Record<string, string | undefined> {
      const { checkable, form } = this;
      return {
        "data-state": checkable.state,
        "data-disabled": dataAttr(form.isDisabled),
        "data-readonly": dataAttr(form.isReadOnly),
        "data-invalid": dataAttr(form.isInvalid),
        "data-required": dataAttr(form.isRequired),
        "data-focus": dataAttr(checkable.hasFocus),
        "data-focus-visible": dataAttr(checkable.hasFocusVisible),
      };
    }
  }
  return CheckableControl;
};

export { CheckableControlMixin };
