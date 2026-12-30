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

/** A mask written with tokens, or a Maskito mask. */
export type InputMaskPattern = string | MaskitoOptions["mask"];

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
  /** Tokens: `#` digit, `A` letter, `W` word character, `?` any, `[a-z]` class, `{n}` repeat, `\` literal. Or a Maskito mask from JavaScript. */
  @Prop() mask?: InputMaskPattern;
  /** Normalizes the value's case before masking. */
  @Prop() textCase: InputTextCase = "none";
  /** Native `autocapitalize` hint. Defaults to `characters` or `none` to match `textCase`. */
  @Prop() autocapitalizeHint?: InputAutocapitalize;
  /** Turns off the browser's spellcheck. */
  @Prop() noSpellcheck = false;
  /** Native `inputmode` hint for the virtual keyboard. It does not restrict the text. */
  @Prop() inputModeHint?: InputMode;
  /** Maximum number of characters. */
  @Prop() maxLength?: number;
  /** Minimum number of characters. */
  @Prop() minLength?: number;
  /** Native validation pattern. */
  @Prop() inputPattern?: string;
  /** Accessible name of the button that shows the password. */
  @Prop() showPasswordLabel = "Show password";

  @State() private passwordVisible = false;

  private textMask?: TextMask;

  @Watch("mask")
  @Watch("textCase")
  syncMask(): void {
    this.reformat();
  }

  protected getInputMask(): InputMask {
    this.textMask = resolveTextMask(this.textMask, this.mask, this.textCase);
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
        spellcheck: this.noSpellcheck ? false : undefined,
        autocapitalize: this.resolvedAutocapitalize,
        inputMode: this.inputModeHint,
        maxLength: this.maxLength,
        minLength: this.minLength,
        pattern: this.inputPattern,
      },
      isPassword
        ? renderPasswordToggle({
            label: this.showPasswordLabel,
            visible: passwordVisible,
            disabled: !this.isEditable,
            onToggle: this.handleTogglePassword,
          })
        : undefined,
    );
  }
}
