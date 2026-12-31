import type { EventEmitter, MixedInCtor } from "@stencil/core";

import { Event, getElement, Method, Prop, Watch } from "@stencil/core";

import type { OptionListController } from "../../controllers/option";
import type { OptionItem, OptionRow } from "../../helpers/option/option";
import type { ControllerHostMixinInstance } from "../controller-host";

import { focusElement } from "../../helpers/dom/focus";
import { applyFieldAria } from "../../helpers/field";

/** The values handed to `openchange` by select and combobox. */
export interface ListOpenChangeDetails {
  open: boolean;
  reason: string;
}

export interface OptionControlMixinInstance {
  items?: OptionItem[];
  optionRows: EventEmitter<OptionRow[]>;
  openChange: EventEmitter<ListOpenChangeDetails>;
  value?: string | string[];
  defaultValue?: string | string[];
  disabled: boolean;
  invalid: boolean;
  readOnly: boolean;
  required: boolean;
  multiple: boolean;
  keepOpen: boolean;
  open?: boolean;
  defaultOpen: boolean;
  focusControl(options?: FocusOptions): Promise<void>;
  getValue(): Promise<string[]>;
}

/** Shared by select and combobox. List it before `ControllerHostMixin`, so it renders after the controllers. */
const OptionControlMixin = (Base: MixedInCtor): MixedInCtor<OptionControlMixinInstance> => {
  // The component supplies the host members; `Mixin()` only passes a plain base.
  const ComponentBase = Base as MixedInCtor<ControllerHostMixinInstance>;
  class WithOptionProps extends ComponentBase {
    declare protected readonly list: OptionListController;

    /** Options supplied as data. Property-only; overrides `qui-option` children. */
    @Prop({ attribute: null }) items?: OptionItem[];
    /** The controlled selection: one value, or an array. An empty string selects nothing. */
    @Prop() value?: string | string[];
    /** The initial selection: one value, or an array. */
    @Prop() defaultValue?: string | string[];
    /** Disables the control. */
    @Prop({ reflect: true }) disabled = false;
    /** Marks the control invalid. */
    @Prop() invalid = false;
    /** Makes the control read-only. */
    @Prop() readOnly = false;
    /** Marks the control required. */
    @Prop() required = false;
    /** Allows multiple selected values. */
    @Prop() multiple = false;
    /** Keeps the list open after a selection. It always stays open with `multiple`. */
    @Prop() keepOpen = false;
    /** The controlled open state. */
    @Prop() open?: boolean;
    /** The initial open state. */
    @Prop() defaultOpen = false;

    /** Emitted when the rendered options change. Fill each row's `slot` to replace its label. */
    @Event({ eventName: "optionrows", bubbles: false, composed: false })
    optionRows!: EventEmitter<OptionRow[]>;

    /** Emitted whenever the list opens or closes. */
    @Event({ eventName: "openchange", bubbles: false })
    openChange!: EventEmitter<ListOpenChangeDetails>;

    componentDidRender(): void {
      super.componentDidRender();
      this.list.announceRows();
      applyFieldAria(this.list.control, this.list.form.fieldApi);
    }

    @Watch("value")
    syncForm(): void {
      this.list.form.sync();
    }

    /** Moves focus to the internal control. */
    @Method()
    async focusControl(options?: FocusOptions): Promise<void> {
      await focusElement(getElement(this), () => this.list.control, options);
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
