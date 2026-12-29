import type { MixedInCtor } from "@stencil/core";

import { Method, Prop, Watch } from "@stencil/core";

import type { CheckableController } from "../../controllers";
import type { ControllerHostMixinInstance } from "../controller-host";

import { FormController, nativeControlValidity } from "../../controllers";
import { dataAttr } from "../../helpers/aria/attr";
import { focusElement } from "../../helpers/dom/focus";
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
  /** State attributes for the root part; descendant parts style from them. */
  readonly stateAttrs: Record<string, string | undefined>;
  focusControl(options?: FocusOptions): Promise<void>;
}

/** Members the mixin reads from the component it is composed into. */
interface CheckableControlBase extends ControllerHostMixinInstance {
  internals: ElementInternals;
}

/**
 * Props, form integration, and field ARIA shared by `qui-checkbox` and
 * `qui-switch`. The component owns its `checked` props, change event,
 * `CheckableController`, and template.
 *
 * List it before `ControllerHostMixin`: its field initializers register a
 * controller, which needs the host's controller set to exist already.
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

    readonly form = new FormController(this, {
      control: createFieldControl(() => this.inputEl, { activateOnLabel: true }),
      state: () => ({
        values: this.checkable.isChecked ? [this.submitValue] : [],
        validationElement: this.inputEl,
      }),
      validity: ({ invalid }) => nativeControlValidity(this.inputEl, invalid),
      onReset: (): void => {
        this.checkable.reset();
      },
      onRestore: (values): void => {
        // Restore state is the controller's values array.
        this.checkable.restore(values.includes(this.submitValue));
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

    get stateAttrs(): Record<string, string | undefined> {
      const { checkable, form } = this;
      return {
        "data-state": checkable.state,
        "data-disabled": dataAttr(form.isDisabled),
        "data-invalid": dataAttr(form.isInvalid),
      };
    }
  }
  return CheckableControl;
};

export { CheckableControlMixin };
