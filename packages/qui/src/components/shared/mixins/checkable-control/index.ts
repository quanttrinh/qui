import type { EventEmitter, MixedInCtor } from "@stencil/core";

import { Event, getElement, Method, Prop, Watch } from "@stencil/core";

import type { ControllerHostMixinInstance } from "../controller-host";

import { CheckableController, FormController, nativeControlValidity } from "../../controllers";
import { dataAttr } from "../../helpers/aria/attr";
import { focusElement } from "../../helpers/dom/focus";
import { applyFieldAria, createFieldControl } from "../../helpers/field";

export interface CheckableControlMixinInstance {
  checked?: boolean;
  defaultChecked: boolean;
  checkedChange: EventEmitter<{ checked: boolean }>;
  readonly checkable: CheckableController;
  disabled: boolean;
  invalid: boolean;
  required: boolean;
  readOnly: boolean;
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
  getChecked(): Promise<boolean>;
}

/** Members the mixin reads from the component it is composed into. */
interface CheckableControlBase extends ControllerHostMixinInstance {
  internals: ElementInternals;
  indeterminate?: boolean;
}

/** Shared by checkbox and switch. List it before `ControllerHostMixin`, which it needs to register controllers. */
const CheckableControlMixin = (Base: MixedInCtor): MixedInCtor<CheckableControlMixinInstance> => {
  // The component supplies these members; `Mixin()` only passes a plain base.
  const ComponentBase = Base as MixedInCtor<CheckableControlBase>;
  class CheckableControl extends ComponentBase {
    /** The controlled checked state. Leave unset for an uncontrolled control. */
    @Prop() checked?: boolean;
    /** The initial checked state for an uncontrolled control. */
    @Prop() defaultChecked = false;
    /** Disables the control. */
    @Prop({ reflect: true }) disabled = false;
    /** Marks the control invalid. */
    @Prop() invalid = false;
    /** Marks the control required. */
    @Prop() required = false;
    /** Makes the control read-only. */
    @Prop() readOnly = false;
    /** The form field value. */
    @Prop() value?: string;

    /** Emitted whenever the checked state changes. */
    @Event({ eventName: "checkedchange" }) checkedChange!: EventEmitter<{ checked: boolean }>;

    inputEl?: HTMLInputElement;
    labelEl?: HTMLElement;

    readonly form = new FormController(this, {
      control: createFieldControl(() => this.inputEl, { activateOnLabel: true }),
      state: () => ({
        values: this.checkable.isChecked ? [this.submitValue] : [],
        validationElement: this.inputEl,
      }),
      validity: () => nativeControlValidity(this.inputEl),
      onReset: (): void => {
        this.checkable.reset();
      },
      onRestore: (values): void => {
        // Restore state is the controller's values array.
        this.checkable.restore(values.includes(this.submitValue));
      },
    });

    readonly checkable = new CheckableController(this, {
      getChecked: (): boolean | undefined => this.checked,
      getDefaultChecked: (): boolean => this.defaultChecked,
      getIndeterminate: (): boolean => this.indeterminate === true,
      isDisabled: (): boolean => this.form.isDisabled,
      isReadOnly: (): boolean => this.form.isReadOnly,
      onChange: (checked: boolean): void => {
        this.checkedChange.emit({ checked });
        this.form.sync();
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
      await focusElement(getElement(this), () => this.inputEl, options);
    }

    /** Returns the current checked state, including uncontrolled changes. */
    @Method()
    async getChecked(): Promise<boolean> {
      return this.checkable.isChecked;
    }

    @Watch("checked")
    @Watch("disabled")
    @Watch("required")
    @Watch("readOnly")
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
