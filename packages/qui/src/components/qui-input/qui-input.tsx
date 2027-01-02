import type { MaskitoOptions } from "@maskito/core";
import type { EventEmitter, VNode } from "@stencil/core";

import {
  Build,
  Mixin,
  AttachInternals,
  Component,
  Element,
  Event,
  Prop,
  Watch,
} from "@stencil/core";

import type { InputMask } from "../shared/mixins/masked-input";
import type { TextCase } from "./case";
import type { resolveTextMask, TextMask } from "./mask-config";

import { ControllerHostMixin, FormControlMixin, ShadowStylesMixin } from "../shared/mixins";
import { loadMaskitoCore, MaskedInputMixin } from "../shared/mixins/masked-input";

type MaskConfigModule = { resolveTextMask: typeof resolveTextMask };
let maskConfig: MaskConfigModule | undefined;
let maskConfigPromise: Promise<MaskConfigModule> | undefined;

/** Loads the mask parser and formatter only when a mask or text case is set. */
function loadMaskConfig(): Promise<MaskConfigModule> {
  maskConfigPromise ??= import("./mask-config").then((module) => {
    maskConfig = module;
    return module;
  });
  return maskConfigPromise;
}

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

/** The values handed to `valuechange` after every edit. */
export interface InputValueDetails {
  /** The text shown in the input, which the form also submits. */
  value: string;
  /** The value without the literals of a mask. */
  unmaskedValue: string;
}

/** A single-line input with optional masks. */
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

  /** Emitted after every edit. */
  @Event({ eventName: "valuechange" }) valueChange!: EventEmitter<InputValueDetails>;

  private textMask?: TextMask;

  @Watch("mask")
  @Watch("textCase")
  syncMask(): void {
    if (this.mask === undefined && this.textCase === "none") {
      this.reformat();
      return;
    }
    if (maskConfig !== undefined) {
      this.reformat();
      return;
    }
    void this.reloadMask();
  }

  protected prepareMask(): Promise<void> | undefined {
    if (this.mask === undefined && this.textCase === "none") {
      return undefined;
    }
    return this.loadMask();
  }

  private async reloadMask(): Promise<void> {
    await this.loadMask();
    this.reformat();
  }

  private async loadMask(): Promise<void> {
    await loadMaskConfig();
    if (!Build.isServer) {
      await loadMaskitoCore();
    }
  }

  protected getInputMask(): InputMask | undefined {
    if (this.mask === undefined && this.textCase === "none") {
      this.textMask = undefined;
      return undefined;
    }
    if (maskConfig === undefined) {
      return undefined;
    }
    this.textMask = maskConfig.resolveTextMask(this.textMask, this.mask, this.textCase);
    return this.textMask;
  }

  protected emitValue(value: string, unmaskedValue: string): void {
    this.valueChange.emit({ value, unmaskedValue });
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

  render(): VNode {
    return this.renderField({
      type: this.inputType,
      spellcheck: this.noSpellcheck ? false : undefined,
      autocapitalize: this.resolvedAutocapitalize,
      inputMode: this.inputModeHint,
      maxLength: this.maxLength,
      minLength: this.minLength,
      pattern: this.inputPattern,
    });
  }
}
