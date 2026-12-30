import type { MixedInCtor } from "@stencil/core";

import { Prop } from "@stencil/core";

import type { FormController } from "../../controllers/form-controller";

export interface FormControlMixinInstance {
  readonly validity: ValidityState;
  readonly validationMessage: string;
  formResetCallback(): void;
  formDisabledCallback(disabled: boolean): void;
  formStateRestoreCallback(state: string | File | FormData | null): void;
}

/** Forwards the browser's form callbacks to the component's `FormController`. */
const FormControlMixin = (Base: MixedInCtor): MixedInCtor<FormControlMixinInstance> => {
  class FormControl extends Base {
    declare protected readonly form: FormController;
    declare internals: ElementInternals;

    /** What is wrong with the value, as on a native control. */
    @Prop({ attribute: null })
    get validity(): ValidityState {
      // Stencil reads props before it sets `internals`.
      return this.internals?.validity;
    }

    /** The browser's own words for what is wrong, or an empty string. */
    @Prop({ attribute: null })
    get validationMessage(): string {
      return this.internals?.validationMessage;
    }

    formResetCallback(): void {
      this.form.reset();
    }

    formDisabledCallback(disabled: boolean): void {
      this.form.setDisabled(disabled);
    }

    formStateRestoreCallback(state: string | File | FormData | null): void {
      this.form.restore(state);
    }
  }
  return FormControl;
};

export { FormControlMixin };
