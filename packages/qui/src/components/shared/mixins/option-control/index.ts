import type { MixedInCtor } from "@stencil/core";

import { Method, Prop, Watch } from "@stencil/core";

import type { OptionListController } from "../../controllers/option";
import type { OptionItem, OptionRender } from "../../helpers/option/option";
import type { ControllerHostMixinInstance } from "../controller-host";

import { focusElement } from "../../helpers/dom/focus";
import { applyFieldAria } from "../../helpers/field";

export interface OptionControlMixinInstance {
  items?: OptionItem[];
  optionRender?: OptionRender;
  value?: string[];
  defaultValue?: string[];
  name?: string;
  disabled: boolean;
  invalid: boolean;
  readOnly: boolean;
  required: boolean;
  multiple: boolean;
  closeOnSelect?: boolean;
  open?: boolean;
  defaultOpen: boolean;
  overscan: number;
  estimateSize: number;
  focusControl(options?: FocusOptions): Promise<void>;
  getValue(): Promise<string[]>;
}

/**
 * Props, methods, and field ARIA shared by `qui-select` and `qui-combobox`. The
 * component creates the `OptionListController` and owns its trigger markup.
 *
 * List it before `ControllerHostMixin` so its `componentDidRender` runs after
 * the controllers.
 *
 * The decorated class is declared with a name because TypeScript does not
 * allow decorators on members of an anonymous class expression.
 */
const OptionControlMixin = (Base: MixedInCtor): MixedInCtor<OptionControlMixinInstance> => {
  // The component supplies the host members; `Mixin()` only passes a plain base.
  const ComponentBase = Base as MixedInCtor<ControllerHostMixinInstance>;
  class WithOptionProps extends ComponentBase {
    declare protected readonly list: OptionListController;

    /** Options supplied as data. Property-only; overrides `qui-option` children. */
    @Prop({ attribute: null }) items?: OptionItem[];
    /**
     * Replaces the entire content of each option row, including the selected
     * indicator. Property-only. State and selection styling remain on the row
     * wrapper.
     */
    @Prop({ attribute: null }) optionRender?: OptionRender;
    /** The controlled selected values. Property-only. */
    @Prop({ attribute: null }) value?: string[];
    /** The initial selected values. Property-only. */
    @Prop({ attribute: null }) defaultValue?: string[];
    /** The form field name. */
    @Prop({ reflect: true }) name?: string;
    /** Disables the control. */
    @Prop() disabled = false;
    /** Marks the control invalid. */
    @Prop() invalid = false;
    /** Makes the control read-only. */
    @Prop() readOnly = false;
    /** Marks the control required. */
    @Prop() required = false;
    /** Allows multiple selected values. */
    @Prop() multiple = false;
    /** Whether selecting an item closes the list. Defaults to `true`. */
    @Prop() closeOnSelect?: boolean;
    /** The controlled open state. */
    @Prop() open?: boolean;
    /** The initial open state. */
    @Prop() defaultOpen = false;
    /** Extra rows rendered above and below the visible window. */
    @Prop() overscan = 6;
    /**
     * Initial row height estimate in pixels. Rendered rows are measured and
     * override this value.
     */
    @Prop() estimateSize = 38;

    componentDidRender(): void {
      super.componentDidRender();
      applyFieldAria(this.list.control, this.list.form.fieldApi);
    }

    @Watch("value")
    @Watch("name")
    syncForm(): void {
      this.list.form.sync();
    }

    /** Moves focus to the internal control. */
    @Method()
    async focusControl(options?: FocusOptions): Promise<void> {
      await focusElement(this.list.control, options);
    }

    /** Returns the current selection, including uncontrolled changes. */
    @Method()
    async getValue(): Promise<string[]> {
      return [...this.list.selection.selected];
    }
  }
  return WithOptionProps;
};

export { OptionControlMixin };
