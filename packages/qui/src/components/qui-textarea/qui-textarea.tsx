import type { EventEmitter, VNode } from "@stencil/core";

import {
  Mixin,
  AttachInternals,
  Component,
  Element,
  Event as StencilEvent,
  h,
  Host,
  Method,
  Prop,
  State,
  Watch,
} from "@stencil/core";

import { FormController, nativeControlValidity } from "../shared/controllers";
import { dataAttr } from "../shared/helpers/aria/attr";
import { focusElement } from "../shared/helpers/dom/focus";
import { nextId } from "../shared/helpers/dom/id";
import { applyFieldAria, createFieldControl } from "../shared/helpers/field";
import { ControllerHostMixin, FormControlMixin, ShadowStylesMixin } from "../shared/mixins";
import { styles } from "./styles";

/** How the native textarea can be resized. */
export type TextareaResize = "none" | "vertical" | "auto";

/** The value handed to `valuechange` after every edit. */
export interface TextareaValueDetails {
  /** The current textarea value. */
  value: string;
}

/** Props applied imperatively or through form association; the template does not read them. */
const IMPERATIVE_PROPS = new Set(["value"]);

/**
 * A multi-line text input with optional auto-growth and a character counter.
 * When nested in `qui-field`, it inherits the field ids and state.
 */
@Component({
  tag: "qui-textarea",
  encapsulation: { type: "shadow" },
})
export class QuiTextarea extends Mixin(ShadowStylesMixin, ControllerHostMixin, FormControlMixin) {
  @Element() host!: HTMLQuiTextareaElement;
  @AttachInternals() internals!: ElementInternals;

  /** The controlled value. */
  @Prop({ mutable: true }) value?: string;
  /** The initial value for an uncontrolled textarea. */
  @Prop() defaultValue?: string;
  /** The form field name. */
  @Prop({ reflect: true }) name?: string;
  /** Overrides the generated textarea id. */
  @Prop() inputId?: string;
  /** Placeholder text. */
  @Prop() placeholder?: string;
  /** Initial number of visible rows; the minimum when `resize` is `"auto"`. */
  @Prop() rows = 4;
  /** How the textarea can be resized. */
  @Prop() resize: TextareaResize = "vertical";
  /** Maximum number of rows when `resize` is `"auto"`. */
  @Prop() maxRows?: number;
  /** Shows a character counter. */
  @Prop() showCount = false;
  /** Maximum number of characters. */
  @Prop() maxLength?: number;
  /** Minimum number of characters. */
  @Prop() minLength?: number;
  /** Autocomplete hint. */
  @Prop() autocomplete?: string;
  /** Whether the browser can spellcheck the value. */
  @Prop() spellcheckHint?: boolean;
  /** Marks the textarea invalid. Ignored while nested in a `qui-field`. */
  @Prop() invalid = false;
  /** Disables the textarea. Ignored while nested in a `qui-field`. */
  @Prop() disabled = false;
  /** Makes the textarea read-only. Ignored while nested in a `qui-field`. */
  @Prop() readOnly = false;
  /** Marks the textarea required. Ignored while nested in a `qui-field`. */
  @Prop() required = false;

  /** Emitted after every edit. */
  @StencilEvent({ eventName: "valuechange", bubbles: true, composed: true })
  private readonly valueChange!: EventEmitter<TextareaValueDetails>;

  @State() private counterValue = "";

  private textareaEl?: HTMLTextAreaElement;
  private counterEl?: HTMLElement;
  private initialValue = "";
  private readonly generatedId = nextId("qui-textarea");
  private readonly counterId = nextId("qui-textarea-counter");
  protected readonly form = new FormController(this, {
    control: createFieldControl(() => this.textareaEl),
    state: () => {
      const value = this.textareaEl?.value;
      return {
        values: value === undefined ? [] : [value],
        validationElement: this.textareaEl,
      };
    },
    validity: ({ invalid }) => nativeControlValidity(this.textareaEl, invalid),
    onReset: (): void => {
      this.value = this.initialValue;
      this.applyValue(this.initialValue);
    },
    onRestore: (values): void => {
      const value = values.at(0) ?? "";
      this.value = value;
      this.applyValue(value);
    },
  });

  componentWillLoad(): void {
    super.componentWillLoad();
    this.initialValue = this.defaultValue ?? this.value ?? "";
    this.counterValue = this.initialValue;
    this.syncInitialValue();
  }

  componentDidLoad(): void {
    super.componentDidLoad();
    this.syncInitialValue();
    this.form.sync();
  }

  componentDidRender(): void {
    super.componentDidRender();
    applyFieldAria(this.textareaEl, this.form.fieldApi, {
      describedBy: this.counterEl === undefined ? [] : [this.counterEl],
    });
  }

  componentShouldUpdate(changes: Record<string, { newVal: unknown; oldVal: unknown }>): boolean {
    const propNames = Object.keys(changes ?? {});
    return propNames.some((propName) => !IMPERATIVE_PROPS.has(propName));
  }

  /** Moves focus to the internal native textarea. */
  @Method()
  async focusControl(options?: FocusOptions): Promise<void> {
    await focusElement(this.textareaEl, options);
  }

  /** Returns the current native textarea value, including uncontrolled edits. */
  @Method()
  async getValue(): Promise<string> {
    return this.textareaEl?.value ?? "";
  }

  @Watch("value")
  syncControlledValue(): void {
    if (this.value === undefined) {
      return;
    }
    this.applyValue(this.value);
  }

  @Watch("required")
  @Watch("invalid")
  @Watch("maxLength")
  syncFormValidity(): void {
    this.form.sync();
  }

  @Watch("showCount")
  syncCounterValue(): void {
    if (this.showCount && this.textareaEl !== undefined) {
      this.counterValue = this.textareaEl.value;
    }
  }

  private get counterText(): string {
    const { length } = this.counterValue;
    return this.maxLength === undefined ? String(length) : `${length}/${this.maxLength}`;
  }

  private syncInitialValue(): void {
    if (this.value !== undefined) {
      this.applyValue(this.value);
      return;
    }
    if (this.defaultValue !== undefined) {
      this.applyValue(this.defaultValue);
    }
  }

  private applyValue(value: string): void {
    if (this.textareaEl !== undefined && this.textareaEl.value !== value) {
      this.textareaEl.value = value;
    }
    if (this.showCount) {
      this.counterValue = value;
    }
    this.form.sync();
  }

  private readonly handleInput = (event: Event): void => {
    const el = event.target;
    if (!(el instanceof HTMLTextAreaElement)) {
      return;
    }
    if (this.showCount) {
      this.counterValue = el.value;
    }
    this.valueChange.emit({ value: el.value });
    this.form.sync();
  };

  render(): VNode {
    return (
      <Host class={styles.host}>
        <div data-scope="textarea" data-part="root" part="root" class={styles.root}>
          <div
            data-scope="textarea"
            data-part="control"
            data-invalid={dataAttr(this.form.isInvalid)}
            data-disabled={dataAttr(this.form.isDisabled)}
            data-readonly={dataAttr(this.form.isReadOnly)}
            class={styles.control}
            part="control"
          >
            <textarea
              {...this.form.controlProps(
                "textarea",
                this.inputId ?? (this.host.id || this.generatedId),
              )}
              readOnly={this.form.isReadOnly}
              ref={(el) => {
                this.textareaEl = el;
              }}
              rows={this.rows}
              placeholder={this.placeholder}
              autocomplete={this.autocomplete}
              spellcheck={this.spellcheckHint}
              maxLength={this.maxLength}
              minLength={this.minLength}
              data-resize={this.resize}
              style={{
                "--textarea-rows": String(this.rows),
                "--textarea-max-rows": this.maxRows?.toString() ?? "",
              }}
              class={styles.textarea}
              part="textarea"
              onInput={this.handleInput}
            />
            {this.showCount ? (
              <span
                ref={(el) => {
                  this.counterEl = el ?? undefined;
                }}
                id={this.counterId}
                data-part="counter"
                part="counter"
                class={styles.counter}
              >
                {this.counterText}
              </span>
            ) : undefined}
          </div>
        </div>
      </Host>
    );
  }
}
