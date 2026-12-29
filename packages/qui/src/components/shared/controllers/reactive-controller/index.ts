/** The host contract for controllers, which `ControllerHostMixin` implements. */
export interface ReactiveControllerHost<TElement extends HTMLElement = HTMLElement> {
  readonly hostElement: TElement;
  addController: (controller: ReactiveController) => void;
  requestUpdate: () => void;
  /** Notifies context subscribers without a render, for providers whose template reads no controller state. */
  notifyUpdate?: () => void;
}

export interface ReactiveController {
  hostConnected?: () => void;
  hostDisconnected?: () => void;
  hostWillLoad?: () => void;
  hostDidLoad?: () => void;
  hostWillRender?: () => void;
  hostDidRender?: () => void;
}

/** Base class for controllers. The constructor registers it with the host. */
export abstract class ReactiveControllerBase<
  THost extends ReactiveControllerHost = ReactiveControllerHost,
> implements ReactiveController {
  protected readonly host: THost;

  /** Type-only: with only optional members, `this` is not assignable to `ReactiveController`. */
  hostConnected?(): void;

  constructor(host: THost) {
    this.host = host;
    host.addController(this);
  }

  protected get hostElement(): HTMLElement {
    return this.host.hostElement;
  }

  protected requestUpdate(): void {
    this.host.requestUpdate();
  }

  /** Notifies without a render, or renders on hosts that only implement `requestUpdate`. */
  protected requestNotify(): void {
    if (this.host.notifyUpdate === undefined) {
      this.host.requestUpdate();
      return;
    }
    this.host.notifyUpdate();
  }
}
