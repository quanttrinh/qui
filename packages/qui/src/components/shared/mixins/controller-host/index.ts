import type { MixedInCtor } from "@stencil/core";

import { forceUpdate, getElement } from "@stencil/core";

import type {
  ReactiveController,
  ReactiveControllerHost,
} from "../../controllers/reactive-controller";

export interface ControllerHostMixinInstance extends ReactiveControllerHost {
  connectedCallback(): void;
  disconnectedCallback(): void;
  componentWillLoad(): void;
  componentDidLoad(): void;
  componentWillRender(): void;
  componentDidRender(): void;
  componentWillUpdate(): void;
  componentDidUpdate(): void;
}

/** Hooks the wrapped class may already define. */
interface ControllerHostBase {
  connectedCallback?(): void;
  disconnectedCallback?(): void;
  componentWillLoad?(): void;
  componentDidLoad?(): void;
  componentWillRender?(): void;
  componentDidRender?(): void;
  componentWillUpdate?(): void;
  componentDidUpdate?(): void;
}

/**
 * Mixin that forwards Stencil lifecycle hooks to registered controllers.
 *
 * Components can compose it with other behavior mixins:
 *
 * ```ts
 * class MyComponent extends Mixin(ControllerHostMixin, FormControlMixin) {}
 * ```
 *
 * Every hook calls the wrapped class first, so mixins that add their own hooks
 * work on either side of this one.
 */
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

    removeController(controller: ReactiveController): void {
      if (!this.controllers.delete(controller)) {
        return;
      }
      if (this.connected) {
        controller.hostDisconnected?.();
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

    componentWillUpdate(): void {
      super.componentWillUpdate?.();
      for (const controller of this.controllers) {
        controller.hostWillUpdate?.();
      }
    }

    componentDidUpdate(): void {
      super.componentDidUpdate?.();
      for (const controller of this.controllers) {
        controller.hostDidUpdate?.();
      }
    }
  };

export { ControllerHostMixin };
