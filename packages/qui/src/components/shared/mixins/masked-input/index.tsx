import type { MaskitoOptions } from "@maskito/core";
import type { EventEmitter, MixedInCtor, VNode } from "@stencil/core";

import { Maskito } from "@maskito/core";
import { Build, Event as StencilEvent, h, Host, Method, Prop, State, Watch } from "@stencil/core";

import { cx } from "#styled-system/css";

import type { FormValidity } from "../../controllers";
import type { ControllerHostMixinInstance } from "../controller-host";

import { FormController, nativeControlValidity } from "../../controllers";
import { dataAttr } from "../../helpers/aria/attr";
import { focusElement } from "../../helpers/dom/focus";
import { applyFieldAria, createFieldControl } from "../../helpers/field";
import { styles } from "./styles";

/** The native `enterkeyhint` hints supported by the inner input. */
export type InputEnterKeyHint = "enter" | "done" | "go" | "next" | "previous" | "search" | "send";

/** The values handed to `valuechange` after every edit. */
export interface InputValueDetails {
  /** The value shown in the input, including mask literals. */
  value: string;
  /** The value with every mask literal removed. */
  unmaskedValue: string;
}

/** How a component turns supplied and typed text into its displayed value. */
export interface InputMask {
  readonly options: MaskitoOptions;
  /** Formats a supplied value, and returns what is left of it without the mask. */
  readonly format: (value: string) => { masked: string; canonical: string };
  /** Extracts the unmasked value from displayed text. */
  readonly unmask: (masked: string) => string;
  /** The submitted form value for displayed text. */
  readonly submit: (masked: string) => string;
}

export interface MaskedInputMixinInstance {
  value?: string | number;
  defaultValue?: string | number;
  name?: string;
  placeholder?: string;
  autocomplete?: string;
  keyboardHint: InputEnterKeyHint | "";
  invalid: boolean;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  readonly form: FormController;
  inputEl?: HTMLInputElement;
  /** Whether the user can edit the value right now. */
  readonly isEditable: boolean;
  /** The displayed text. */
  readonly text: string;
  /** Applies a changed mask to the current value. */
  reformat(): void;
  /** Renders the `prefix` and `suffix` slots around the native input, then `trailing`. */
  renderField(inputProps: Record<string, unknown>, trailing?: VNode | VNode[]): VNode;
  connectedCallback(): void;
  disconnectedCallback(): void;
  focusControl(options?: FocusOptions): Promise<void>;
  getValue(): Promise<string>;
}

/** Members the mixin reads from the component it is composed into. */
interface MaskedInputBase extends ControllerHostMixinInstance {
  internals: ElementInternals;
  /** The current mask. Return the same object until a setting changes. */
  getInputMask(): InputMask;
  /** Replaces the native input's own validity. */
  inputValidity?(invalid: boolean): FormValidity;
  /** Called whenever the displayed text changes. */
  textChanged?(): void;
}

/** Props applied to the native input directly; the template does not read them. */
const IMPERATIVE_PROPS = new Set(["value"]);

/**
 * Text state, masking, form integration, and field markup shared by `qui-input`,
 * `qui-number-input` and `qui-date-picker`. The component supplies the mask and its own controls.
 *
 * The native input owns the text: `value` replaces it when set, and typing only
 * emits. List it before `ControllerHostMixin`, like `CheckableControlMixin`.
 *
 * Import it from this file, not the mixins index, so that only masked inputs
 * depend on Maskito.
 */
const MaskedInputMixin = (Base: MixedInCtor): MixedInCtor<MaskedInputMixinInstance> => {
  // The component supplies these members; `Mixin()` only passes a plain base.
  const ComponentBase = Base as MixedInCtor<MaskedInputBase>;
  class MaskedInput extends ComponentBase {
    /** The value. Setting it replaces the text; typing never writes back to it. */
    @Prop() value?: string | number;
    /** The initial value for an uncontrolled input. */
    @Prop() defaultValue?: string | number;
    /** The form field name. */
    @Prop({ reflect: true }) name?: string;
    /** Placeholder text. */
    @Prop() placeholder?: string;
    /** Autocomplete hint. */
    @Prop() autocomplete?: string;
    /** Native `enterkeyhint` hint for the virtual keyboard. */
    @Prop() keyboardHint: InputEnterKeyHint | "" = "";
    /** Marks the input invalid. Ignored while nested in a `qui-field`. */
    @Prop() invalid = false;
    /** Disables the input. Ignored while nested in a `qui-field`. */
    @Prop() disabled = false;
    /** Makes the input read-only. Ignored while nested in a `qui-field`. */
    @Prop() readOnly = false;
    /** Marks the input required. Ignored while nested in a `qui-field`. */
    @Prop() required = false;

    /** Emitted after every edit with the masked and unmasked values. */
    @StencilEvent({ eventName: "valuechange", bubbles: true, composed: true })
    valueChange!: EventEmitter<InputValueDetails>;

    @State() hasPrefix = false;
    @State() hasSuffix = false;

    inputEl?: HTMLInputElement;
    private maskito?: { instance: Maskito; element: HTMLInputElement; options: MaskitoOptions };
    private initialValue = "";
    private canonicalValue = "";
    private lastEmittedValue?: InputValueDetails;

    readonly form = new FormController(this, {
      control: createFieldControl(() => this.inputEl),
      state: () => {
        const value = this.inputEl?.value;
        return {
          values: value === undefined ? [] : [this.getInputMask().submit(value)],
          validationElement: this.inputEl,
        };
      },
      validity: ({ invalid }) =>
        this.inputValidity?.(invalid) ?? nativeControlValidity(this.inputEl, invalid),
      onReset: (): void => {
        this.applyValue(String(this.value ?? this.initialValue));
      },
      onRestore: (values): void => {
        this.applyValue(values.at(0) ?? "");
      },
    });

    connectedCallback(): void {
      super.connectedCallback();
      this.syncMaskito();
    }

    componentWillLoad(): void {
      super.componentWillLoad();
      this.initialValue = String(this.defaultValue ?? this.value ?? "");
      this.applyInitialValue();
    }

    componentDidLoad(): void {
      super.componentDidLoad();
      // Apply the initial value to the native input; state is already seeded.
      this.applyInitialValue();
      if (this.value !== undefined) {
        this.reportNormalizedValue(String(this.value));
      }
      this.form.sync();
    }

    componentDidRender(): void {
      super.componentDidRender();
      applyFieldAria(this.inputEl, this.form.fieldApi);
    }

    componentShouldUpdate(changes: Record<string, { newVal: unknown; oldVal: unknown }>): boolean {
      return Object.keys(changes ?? {}).some((propName) => !IMPERATIVE_PROPS.has(propName));
    }

    disconnectedCallback(): void {
      super.disconnectedCallback();
      this.destroyMaskito();
    }

    /** Moves focus to the internal native input. */
    @Method()
    async focusControl(options?: FocusOptions): Promise<void> {
      await focusElement(this.inputEl, options);
    }

    /** Returns the current native input value, including uncontrolled edits. */
    @Method()
    async getValue(): Promise<string> {
      return this.inputEl?.value ?? "";
    }

    @Watch("value")
    syncSuppliedValue(): void {
      if (this.value === undefined) {
        return;
      }
      this.applyValue(String(this.value));
      this.reportNormalizedValue(String(this.value));
    }

    @Watch("required")
    @Watch("invalid")
    syncFormValidity(): void {
      this.form.sync();
    }

    get isEditable(): boolean {
      return !this.form.isDisabled && !this.form.isReadOnly;
    }

    get text(): string {
      return this.inputEl?.value ?? this.canonicalValue;
    }

    reformat(): void {
      const el = this.inputEl;
      if (el === undefined) {
        return;
      }
      const caret = el.selectionStart ?? el.value.length;
      const previous = this.canonicalValue;
      this.syncMaskito();
      this.applyValue(previous);
      if (this.value !== undefined) {
        this.reportNormalizedValue(previous);
      }
      if (el.ownerDocument.activeElement === el) {
        const position = Math.min(caret, el.value.length);
        el.setSelectionRange(position, position);
      }
    }

    private syncMaskito(): void {
      const element = this.inputEl;
      if (!Build.isBrowser || element === undefined) {
        this.destroyMaskito();
        return;
      }
      const { options } = this.getInputMask();
      if (this.maskito?.element === element && this.maskito.options === options) {
        return;
      }
      this.destroyMaskito();
      this.maskito = { instance: new Maskito(element, options), element, options };
      // This runs after Maskito's listener so the caret reflects the pre-mask selection.
      element.addEventListener("input", this.handleInput);
    }

    private destroyMaskito(): void {
      this.maskito?.instance.destroy();
      this.maskito?.element.removeEventListener("input", this.handleInput);
      this.maskito = undefined;
    }

    /** Without a value or default, text entered before loading stays. */
    private applyInitialValue(): void {
      const value = this.value ?? this.defaultValue;
      if (value !== undefined) {
        this.applyValue(String(value));
      }
    }

    private applyValue(value: string): void {
      const { canonical, masked } = this.getInputMask().format(value);
      this.canonicalValue = canonical;
      if (this.inputEl !== undefined && this.inputEl.value !== masked) {
        this.inputEl.value = masked;
      }
      // A later edit back to the last emitted text is a change again.
      this.lastEmittedValue = undefined;
      this.textChanged?.();
      this.form.sync();
    }

    /** Tells the owner when a mask or filter changed the value it supplied. */
    private reportNormalizedValue(supplied: string): void {
      if (supplied !== this.canonicalValue) {
        this.emitValue(this.text, this.canonicalValue);
      }
    }

    private readonly handleInput = (event: Event): void => {
      const element = event.target;
      if (!(element instanceof HTMLInputElement)) {
        return;
      }
      this.canonicalValue = this.getInputMask().unmask(element.value);
      this.textChanged?.();
      this.emitValue(element.value, this.canonicalValue);
      this.form.sync();
    };

    private emitValue(value: string, unmaskedValue: string): void {
      if (
        this.lastEmittedValue?.value === value &&
        this.lastEmittedValue.unmaskedValue === unmaskedValue
      ) {
        return;
      }
      this.lastEmittedValue = { value, unmaskedValue };
      this.valueChange.emit({ value, unmaskedValue });
    }

    private readonly setInputElement = (element?: HTMLInputElement): void => {
      if (this.inputEl === element) {
        return;
      }
      this.inputEl = element;
      this.syncMaskito();
    };

    /** Slot contents are invisible to `:empty`, so track them for affix padding. */
    private readonly handleSlotChange = (event: Event): void => {
      const slot = event.target;
      if (!(slot instanceof HTMLSlotElement)) {
        return;
      }
      const filled = slot
        .assignedNodes()
        .some((node) => node.nodeType === 1 || (node.textContent ?? "").trim() !== "");
      if (slot.name === "prefix") {
        this.hasPrefix = filled;
      } else if (slot.name === "suffix") {
        this.hasSuffix = filled;
      }
    };

    renderField(inputProps: Record<string, unknown>, trailing?: VNode | VNode[]): VNode {
      const { form } = this;
      return (
        <Host class={styles.host}>
          <div part="root" class={styles.root}>
            <div
              data-invalid={dataAttr(form.isInvalid)}
              data-disabled={dataAttr(form.isDisabled)}
              data-readonly={dataAttr(form.isReadOnly)}
              class={styles.control}
              part="control"
            >
              <span part="prefix" class={cx(styles.affix, this.hasPrefix && styles.affixStart)}>
                <slot name="prefix" onSlotchange={this.handleSlotChange} />
              </span>

              <input
                {...form.controlProps}
                readOnly={form.isReadOnly}
                ref={this.setInputElement}
                placeholder={this.placeholder}
                {...inputProps}
                autocomplete={this.autocomplete}
                enterKeyHint={this.keyboardHint === "" ? undefined : this.keyboardHint}
                class={styles.input}
                part="input"
              />

              <span part="suffix" class={cx(styles.affix, this.hasSuffix && styles.affixEnd)}>
                <slot name="suffix" onSlotchange={this.handleSlotChange} />
              </span>

              {trailing}
            </div>
          </div>
        </Host>
      );
    }
  }
  return MaskedInput;
};

export { MaskedInputMixin };
