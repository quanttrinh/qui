import type { MixedInCtor } from "@stencil/core";

import { forceUpdate, getElement } from "@stencil/core";

import type {
  ReactiveController,
  ReactiveControllerHost,
} from "../../controllers/reactive-controller";

export interface ControllerHostMixinInstance extends ReactiveControllerHost {
  connectedCallback(): void;
  disconnectedCallback(): void;
  componentWillLoad(): void | Promise<void>;
  componentDidLoad(): void;
  componentWillRender(): void;
  componentDidRender(): void;
}

interface ControllerHostBase {
  connectedCallback?(): void;
  disconnectedCallback?(): void;
  componentWillLoad?(): void;
  componentDidLoad?(): void;
  componentWillRender?(): void;
  componentDidRender?(): void;
}

/** Forwards lifecycle hooks to controllers after the wrapped class, so mixin order does not matter. */
const ControllerHostMixin = (
  Base: MixedInCtor<ControllerHostBase>,
): MixedInCtor<ControllerHostMixinInstance> =>
  class extends Base implements ReactiveControllerHost {
    private readonly controllers = new Set<ReactiveController>();
    private connected = false;

    get hostElement(): HTMLElement {
      return getElement(this);
    }

    addController(controller: ReactiveController): void {
      if (this.controllers.has(controller)) {
        return;
      }
      this.controllers.add(controller);
      if (this.connected) {
        controller.hostConnected?.();
      }
    }

    requestUpdate(): void {
      forceUpdate(this.hostElement);
      this.onRequestUpdate?.();
    }

    notifyUpdate(): void {
      if (this.onRequestUpdate === undefined) {
        forceUpdate(this.hostElement);
        return;
      }
      this.onRequestUpdate();
    }

    /** Runs after a controller requests a render or notification. */
    protected onRequestUpdate?(): void;

    connectedCallback(): void {
      super.connectedCallback?.();
      this.connected = true;
      for (const controller of this.controllers) {
        controller.hostConnected?.();
      }
    }

    disconnectedCallback(): void {
      super.disconnectedCallback?.();
      this.connected = false;
      for (const controller of this.controllers) {
        controller.hostDisconnected?.();
      }
    }

    componentWillLoad(): void {
      super.componentWillLoad?.();
      for (const controller of this.controllers) {
        controller.hostWillLoad?.();
      }
    }

    componentDidLoad(): void {
      super.componentDidLoad?.();
      for (const controller of this.controllers) {
        controller.hostDidLoad?.();
      }
    }

    componentWillRender(): void {
      super.componentWillRender?.();
      for (const controller of this.controllers) {
        controller.hostWillRender?.();
      }
    }

    componentDidRender(): void {
      super.componentDidRender?.();
      for (const controller of this.controllers) {
        controller.hostDidRender?.();
      }
    }
  };

export { ControllerHostMixin };
