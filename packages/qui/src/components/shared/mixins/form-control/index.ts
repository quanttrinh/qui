import type { MixedInCtor } from "@stencil/core";

import type { FormController } from "../../controllers/form-controller";

export interface FormControlMixinInstance {
  formResetCallback(): void;
  formDisabledCallback(disabled: boolean): void;
  formStateRestoreCallback(state: string | File | FormData | null): void;
}

/** Forwards the browser's form callbacks to the component's `FormController`. */
const FormControlMixin = (Base: MixedInCtor): MixedInCtor<FormControlMixinInstance> =>
  class extends Base {
    declare protected readonly form: FormController;

    formResetCallback(): void {
      this.form.reset();
    }

    formDisabledCallback(disabled: boolean): void {
      this.form.setDisabled(disabled);
    }

    formStateRestoreCallback(state: string | File | FormData | null): void {
      this.form.restore(state);
    }
  };

export { FormControlMixin };
