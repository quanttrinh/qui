import type { Maskito, MaskitoOptions } from "@maskito/core";
import type { MixedInCtor, VNode } from "@stencil/core";

import { Build, getElement, h, Host, Method, Prop, State, Watch } from "@stencil/core";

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

/** The values handed to `valuechange` by inputs that submit a plain value. */
export interface FormattedValueDetails {
  /** The value as the form submits it. */
  value: string;
  /** The text shown in the input. */
  formattedValue: string;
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
  readonly text: string;
  /** Applies a changed mask to the current value. */
  reformat(): void;
  /** Renders only the native input. `inputProps` win over the defaults. */
  renderInput(inputProps: Record<string, unknown>): VNode;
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
  /** The current mask. Return the same object until a setting changes, or `undefined` for identity. */
  getInputMask(): InputMask | undefined;
  /** Replaces the native input's own validity. */
  inputValidity?(): FormValidity;
  textChanged?(): void;
  /** Emits `valuechange` for the text shown and what is left of it without the mask. */
  emitValue(text: string, unmasked: string): void;
}

/** Props applied to the native input directly; the template does not read them. */
const IMPERATIVE_PROPS = new Set(["value"]);

type MaskitoConstructor = new (element: HTMLInputElement, options: MaskitoOptions) => Maskito;
interface MaskitoModule {
  Maskito: MaskitoConstructor;
}
let maskitoCore: MaskitoModule | undefined;
let maskitoCorePromise: Promise<MaskitoModule> | undefined;

/** Loads `@maskito/core` once and keeps it available for synchronous attachment. */
export function loadMaskitoCore(): Promise<void> {
  maskitoCorePromise ??= import("./maskito").then((module) => {
    maskitoCore = module;
    return module;
  });
  return maskitoCorePromise.then(() => undefined);
}

/** Shared by masked inputs. The native input owns the text. List it before `ControllerHostMixin`. */
const MaskedInputMixin = (Base: MixedInCtor): MixedInCtor<MaskedInputMixinInstance> => {
  // The component supplies these members; `Mixin()` only passes a plain base.
  const ComponentBase = Base as MixedInCtor<MaskedInputBase>;
  class MaskedInput extends ComponentBase {
    /** The value. Setting it replaces the text; typing never writes back to it. */
    @Prop() value?: string | number;
    /** The initial value for an uncontrolled input. */
    @Prop() defaultValue?: string | number;
    /** Placeholder text. */
    @Prop() placeholder?: string;
    /** Autocomplete hint. */
    @Prop() autocomplete?: string;
    /** Native `enterkeyhint` hint for the virtual keyboard. */
    @Prop() keyboardHint: InputEnterKeyHint | "" = "";
    /** Marks the input invalid. Ignored while nested in a `qui-field`. */
    @Prop() invalid = false;
    /** Disables the input. */
    @Prop({ reflect: true }) disabled = false;
    /** Makes the input read-only. Ignored while nested in a `qui-field`. */
    @Prop() readOnly = false;
    /** Marks the input required. Ignored while nested in a `qui-field`. */
    @Prop() required = false;

    @State() hasPrefix = false;
    @State() hasSuffix = false;

    inputEl?: HTMLInputElement;
    private maskito?: { instance: Maskito; element: HTMLInputElement; options: MaskitoOptions };
    private listenerEl?: HTMLInputElement;
    private initialValue = "";
    private canonicalValue = "";
    private lastEmitted?: { text: string; unmasked: string };

    readonly form = new FormController(this, {
      control: createFieldControl(() => this.inputEl),
      state: () => {
        const value = this.inputEl?.value;
        return {
          values: value === undefined ? [] : [this.submittedValue(value)],
          validationElement: this.inputEl,
        };
      },
      validity: () => this.inputValidity?.() ?? nativeControlValidity(this.inputEl),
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

    componentWillLoad(): void | Promise<void> {
      const base = super.componentWillLoad();
      // Server-rendered pages fire `slotchange` before hydration.
      this.syncAffixes();
      this.initialValue = String(this.defaultValue ?? this.value ?? "");
      const prepared = this.prepareMask();
      if (base === undefined && prepared === undefined) {
        this.applyInitialValue();
        return undefined;
      }
      return this.applyInitialValueAfter(base, prepared);
    }

    /** Loads what the mask needs before the first render. Undefined when no mask is set. */
    protected prepareMask(): Promise<void> | undefined {
      if (Build.isServer || this.getInputMask() === undefined) {
        return undefined;
      }
      return loadMaskitoCore();
    }

    private async applyInitialValueAfter(
      base: void | Promise<void>,
      prepared: Promise<void> | undefined,
    ): Promise<void> {
      await base;
      await prepared;
      this.applyInitialValue();
    }

    componentDidLoad(): void {
      super.componentDidLoad();
      // Apply the initial value to the native input; state is already seeded.
      this.applyInitialValue();
      if (this.value !== undefined) {
        this.reportNormalizedValue(String(this.value));
      }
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
      await focusElement(getElement(this), () => this.inputEl, options);
    }

    /** Returns the value as the form submits it, including uncontrolled edits. */
    @Method()
    async getValue(): Promise<string> {
      return this.submittedValue(this.inputEl?.value ?? "");
    }

    @Watch("value")
    syncSuppliedValue(): void {
      if (this.value === undefined || this.isEcho(String(this.value))) {
        return;
      }
      this.applyValue(String(this.value));
      this.reportNormalizedValue(String(this.value));
    }

    @Watch("required")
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
      const mask = this.getInputMask();
      if (mask === undefined) {
        this.destroyMaskito();
        this.listenInput(element);
        return;
      }
      if (this.maskito?.element === element && this.maskito.options === mask.options) {
        return;
      }
      const Maskito = maskitoCore?.Maskito;
      if (Maskito === undefined) {
        // Load the mask library on demand, keeping plain input working until it arrives.
        this.destroyMaskito();
        this.listenInput(element);
        void this.attachMask(element);
        return;
      }
      this.destroyMaskito();
      this.maskito = {
        instance: new Maskito(element, mask.options),
        element,
        options: mask.options,
      };
      // This runs after Maskito's listener so the caret reflects the pre-mask selection.
      this.listenInput(element);
    }

    private async attachMask(element: HTMLInputElement): Promise<void> {
      await loadMaskitoCore();
      if (this.inputEl === element) {
        this.syncMaskito();
      }
    }

    private listenInput(element: HTMLInputElement): void {
      if (this.listenerEl === element) {
        return;
      }
      this.listenerEl?.removeEventListener("input", this.handleInput);
      element.addEventListener("input", this.handleInput);
      this.listenerEl = element;
    }

    private destroyMaskito(): void {
      this.maskito?.instance.destroy();
      this.maskito = undefined;
      this.listenerEl?.removeEventListener("input", this.handleInput);
      this.listenerEl = undefined;
    }

    /** Without a value or default, text entered before loading stays. */
    private applyInitialValue(): void {
      const value = this.value ?? this.defaultValue;
      if (value !== undefined) {
        this.applyValue(String(value));
      }
    }

    private applyValue(value: string): void {
      const mask = this.getInputMask();
      const formatted = mask === undefined ? undefined : mask.format(value);
      this.canonicalValue = formatted?.canonical ?? value;
      const masked = formatted?.masked ?? value;
      if (this.inputEl !== undefined && this.inputEl.value !== masked) {
        this.inputEl.value = masked;
      }
      // A later edit back to the last emitted text is a change again.
      this.lastEmitted = undefined;
      this.textChanged?.();
      this.form.sync();
    }

    private submittedValue(text: string): string {
      return this.getInputMask()?.submit(text) ?? text;
    }

    /** Whether the owner only handed back the last edit. Applying it could drop unfinished text, such as `12.`. */
    private isEcho(supplied: string): boolean {
      return (
        this.lastEmitted !== undefined && this.submittedValue(this.lastEmitted.text) === supplied
      );
    }

    /** Tells the owner when a mask or filter changed the value it supplied. */
    private reportNormalizedValue(supplied: string): void {
      if (supplied !== this.canonicalValue) {
        this.reportValue(this.text);
      }
    }

    private readonly handleInput = (event: Event): void => {
      const element = event.target;
      if (!(element instanceof HTMLInputElement)) {
        return;
      }
      this.canonicalValue = this.getInputMask()?.unmask(element.value) ?? element.value;
      this.textChanged?.();
      this.reportValue(element.value);
      this.form.sync();
    };

    private reportValue(text: string): void {
      const unmasked = this.canonicalValue;
      if (this.lastEmitted?.text === text && this.lastEmitted.unmasked === unmasked) {
        return;
      }
      this.lastEmitted = { text, unmasked };
      this.emitValue(text, unmasked);
    }

    private readonly setInputElement = (element?: HTMLInputElement): void => {
      if (this.inputEl === element) {
        return;
      }
      this.inputEl = element;
      this.syncMaskito();
    };

    /** Slot contents are invisible to `:empty`, so track them for affix padding. */
    private readonly syncAffixes = (): void => {
      const slots = new Set(
        Array.from(this.hostElement.children, (child) => child.getAttribute("slot")),
      );
      this.hasPrefix = slots.has("prefix");
      this.hasSuffix = slots.has("suffix");
    };

    renderInput(inputProps: Record<string, unknown>): VNode {
      return (
        <input
          {...this.form.controlProps}
          readOnly={this.form.isReadOnly}
          ref={this.setInputElement}
          placeholder={this.placeholder}
          autocomplete={this.autocomplete}
          enterKeyHint={this.keyboardHint === "" ? undefined : this.keyboardHint}
          class={styles.input}
          part="input"
          {...inputProps}
        />
      );
    }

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
                <slot name="prefix" onSlotchange={this.syncAffixes} />
              </span>

              {this.renderInput(inputProps)}

              <span part="suffix" class={cx(styles.affix, this.hasSuffix && styles.affixEnd)}>
                <slot name="suffix" onSlotchange={this.syncAffixes} />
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
