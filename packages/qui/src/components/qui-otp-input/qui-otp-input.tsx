import type { EventEmitter, VNode } from "@stencil/core";

import {
  Mixin,
  AttachInternals,
  Component,
  Element,
  Event,
  h,
  Host,
  Prop,
  Watch,
} from "@stencil/core";

import type { TextCase } from "../qui-input/case";
import type { TextMask } from "../qui-input/mask-config";
import type { InputMask } from "../shared/mixins/masked-input";

import { resolveTextMask } from "../qui-input/mask-config";
import { dataAttr } from "../shared/helpers/aria/attr";
import { clientStyle } from "../shared/helpers/dom/client-style";
import { ControllerHostMixin, FormControlMixin, ShadowStylesMixin } from "../shared/mixins";
import { MaskedInputMixin } from "../shared/mixins/masked-input";
import { styles } from "./styles";

const DEFAULT_LENGTH = 6;

/** A one-time code input. It is one native input, so autofill, paste and screen readers work. */
@Component({
  tag: "qui-otp-input",
  encapsulation: { type: "shadow" },
})
export class QuiOtpInput extends Mixin(
  ShadowStylesMixin,
  MaskedInputMixin,
  ControllerHostMixin,
  FormControlMixin,
) {
  @Element() host!: HTMLQuiOtpInputElement;
  @AttachInternals() internals!: ElementInternals;

  /** Number of characters in the code. */
  @Prop() codeLength = DEFAULT_LENGTH;
  /** Allows the letters A to Z as well as digits. */
  @Prop() alphanumeric = false;
  /** Normalizes the case of letters. */
  @Prop() textCase: TextCase = "none";

  /** Emitted after every edit. */
  @Event({ eventName: "valuechange" }) valueChange!: EventEmitter<{ value: string }>;

  private textMask?: TextMask;
  private otpMask?: InputMask;

  @Watch("codeLength")
  @Watch("alphanumeric")
  @Watch("textCase")
  syncMask(): void {
    this.reformat();
  }

  protected getInputMask(): InputMask {
    const pattern = `${this.alphanumeric ? "[A-Za-z0-9]" : "[0-9]"}{${String(this.cells)}}`;
    const textMask = resolveTextMask(this.textMask, pattern, this.textCase);
    if (this.otpMask === undefined || this.textMask !== textMask) {
      this.textMask = textMask;
      // Typing over a character corrects it instead of moving the rest.
      this.otpMask = { ...textMask, options: { ...textMask.options, overwriteMode: "replace" } };
    }
    return this.otpMask;
  }

  protected emitValue(value: string): void {
    this.valueChange.emit({ value });
  }

  private get cells(): number {
    return Number.isInteger(this.codeLength) && this.codeLength > 0
      ? this.codeLength
      : DEFAULT_LENGTH;
  }

  private get autocapitalizeHint(): string {
    return this.textCase === "uppercase" ? "characters" : "none";
  }

  render(): VNode {
    const { cells, form } = this;
    return (
      <Host class={styles.host}>
        <div
          part="root"
          class={styles.root}
          data-length={cells}
          style={clientStyle({ "--qui-otp-input-length": String(cells) })}
        >
          <div
            data-invalid={dataAttr(form.isInvalid)}
            data-disabled={dataAttr(form.isDisabled)}
            data-readonly={dataAttr(form.isReadOnly)}
            class={styles.control}
            part="control"
          >
            {this.renderInput({
              type: "text",
              // Codes read left to right in every language.
              dir: "ltr",
              inputMode: this.alphanumeric ? "text" : "numeric",
              autocapitalize: this.autocapitalizeHint,
              autocomplete: this.autocomplete ?? "one-time-code",
              spellcheck: false,
              // `minlength` ignores values set from code, and `maxlength` cuts pasted text too early.
              pattern: `.{${String(cells)}}`,
              class: styles.input,
            })}
          </div>
        </div>
      </Host>
    );
  }
}
