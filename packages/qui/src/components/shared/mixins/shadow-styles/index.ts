import type { MixedInCtor } from "@stencil/core";

import { getElement } from "@stencil/core";

import { ensureShadowStylesheet } from "../../../../utilities/styles";

export interface ShadowStylesMixinInstance {
  connectedCallback(): void;
}

/** Members the mixin reads from whatever class it is composed with. */
interface ShadowStylesBase {
  connectedCallback?(): void;
}

/** Links the shared stylesheet into the shadow root. Only styled components need it. */
const ShadowStylesMixin = (
  Base: MixedInCtor<ShadowStylesBase>,
): MixedInCtor<ShadowStylesMixinInstance> =>
  class extends Base {
    connectedCallback(): void {
      super.connectedCallback?.();
      ensureShadowStylesheet(getElement(this));
    }
  };

export { ShadowStylesMixin };
