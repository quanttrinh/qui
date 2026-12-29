import type { MaskitoOptions } from "@maskito/core";
import type { VNode } from "@stencil/core";

import { Mixin, AttachInternals, Component, Element, Prop, State, Watch } from "@stencil/core";

import type { InputMask } from "../shared/mixins/masked-input";
import type { TextCase } from "./case";
import type { TextMask } from "./mask-config";

import { ControllerHostMixin, FormControlMixin, ShadowStylesMixin } from "../shared/mixins";
import { MaskedInputMixin } from "../shared/mixins/masked-input";
import { resolveTextMask } from "./mask-config";
import { renderPasswordToggle } from "./password-toggle";

/** The input types `qui-input` can render. Use `qui-number-input` for numbers. */
export type InputType = "text" | "tel" | "search" | "password" | "url";

/** The `inputmode` hints supported by the native input. */
export type InputMode =
  | "none"
  | "text"
  | "tel"
  | "url"
  | "email"
  | "numeric"
  | "decimal"
  | "search";

/** How the input normalizes the value's case. */
export type InputTextCase = TextCase;

/** The native `autocapitalize` hints supported by the inner input. */
export type InputAutocapitalize = "none" | "off" | "sentences" | "on" | "words" | "characters";

/** A single-line input with optional masks and a password visibility toggle. */
@Component({
  tag: "qui-input",
  encapsulation: { type: "shadow" },
})
export class QuiInput extends Mixin(
  ShadowStylesMixin,
  MaskedInputMixin,
  ControllerHostMixin,
  FormControlMixin,
) {
  @Element() host!: HTMLQuiInputElement;
  @AttachInternals() internals!: ElementInternals;

  /** The input type to render. */
  @Prop() inputType: InputType = "text";
  /** Mask tokens: `#` digit, `A` letter, `W` word character, `?` any, `[a-z]` class, `{n}` repeat, `\` literal. */
  @Prop() mask?: string;
  /** A native Maskito mask, which takes precedence over `mask`. Property-only. */
  @Prop({ attribute: null }) maskExpression?: MaskitoOptions["mask"];
  /** Normalizes the value's case before masking. */
  @Prop() textCase: InputTextCase = "none";
  /** Native `autocapitalize` hint. Defaults to `characters` or `none` to match `textCase`. */
  @Prop() autocapitalizeHint?: InputAutocapitalize;
  /** Native `spellcheck` hint for text and search inputs. */
  @Prop() spellcheckHint?: boolean;
  /** Input mode hint. */
  @Prop() inputModeHint?: InputMode;
  /** Numeric and decimal input modes drop a leading minus when this is zero or more. */
  @Prop() min?: number;
  /** Maximum number of characters. */
  @Prop() maxLength?: number;
  /** Minimum number of characters. */
  @Prop() minLength?: number;
  /** Native validation pattern. */
  @Prop() inputPattern?: string;

  @State() private passwordVisible = false;

  private textMask?: TextMask;

  @Watch("mask")
  @Watch("maskExpression")
  @Watch("textCase")
  @Watch("inputModeHint")
  @Watch("min")
  syncMask(): void {
    this.reformat();
  }

  protected getInputMask(): InputMask {
    const mode = this.inputModeHint;
    this.textMask = resolveTextMask(this.textMask, {
      mask: this.mask,
      maskExpression: this.maskExpression,
      textCase: this.textCase,
      filterMode: mode === "numeric" || mode === "decimal" ? mode : undefined,
      allowNegative: this.min == null || this.min < 0,
    });
    return this.textMask;
  }

  private get resolvedAutocapitalize(): InputAutocapitalize | undefined {
    if (this.autocapitalizeHint !== undefined) {
      return this.autocapitalizeHint;
    }
    if (this.textCase === "uppercase") {
      return "characters";
    }
    return this.textCase === "lowercase" ? "none" : undefined;
  }

  private readonly handleTogglePassword = (): void => {
    this.passwordVisible = !this.passwordVisible;
  };

  render(): VNode {
    const { inputType, passwordVisible } = this;
    const isPassword = inputType === "password";
    return this.renderField(
      {
        type: isPassword && passwordVisible ? "text" : inputType,
        spellcheck:
          inputType === "text" || inputType === "search" ? this.spellcheckHint : undefined,
        autocapitalize: this.resolvedAutocapitalize,
        inputMode: this.inputModeHint,
        maxLength: this.maxLength,
        minLength: this.minLength,
        pattern: this.inputPattern,
      },
      isPassword
        ? renderPasswordToggle({
            visible: passwordVisible,
            disabled: !this.isEditable,
            onToggle: this.handleTogglePassword,
          })
        : undefined,
    );
  }
}
