import type { Context, ContextCallback } from "@lit/context";

import { ContextEvent, ContextProvider, ContextRoot } from "@lit/context";

type UnknownContext = Context<unknown, unknown>;

/** Adds the one operation `@lit/context` lacks: retiring a provider. */
class QuiContextProvider<Value> extends ContextProvider<Context<unknown, Value | undefined>> {
  private readonly key: Context<unknown, Value | undefined>;

  constructor(host: HTMLElement, key: Context<unknown, Value>, value: Value) {
    super(host, { context: key, initialValue: value });
    this.key = key;
    // Wake consumers that asked before this provider existed.
    this.hostConnected();
  }

  /** Detaches the provider and lets each subscriber find the next provider up. */
  retire(): void {
    this.host.removeEventListener("context-request", this.onContextRequest);
    this.host.removeEventListener("context-provider", this.onProviderRequest);
    const subscribers = [...this.subscriptions];
    this.clearCallbacks();
    for (const [deliver, { consumerHost }] of subscribers) {
      deliver(undefined);
      consumerHost.dispatchEvent(new ContextEvent(this.key, consumerHost, deliver, true));
    }
  }
}

/** The provider operations used here, independent of the value type. */
interface ProviderEntry {
  // Method syntax keeps the parameter bivariant, so any provider fits.
  // oxlint-disable-next-line typescript/method-signature-style
  setValue(value: unknown): void;
  updateObservers: () => void;
  retire: () => void;
}

const providers = new WeakMap<Element, Map<UnknownContext, ProviderEntry>>();
const roots = new WeakSet<Document>();

/** Queues requests that no provider answered yet, so a late provider can. */
function ensureRoot(host: HTMLElement): void {
  const { ownerDocument } = host;
  if (!roots.has(ownerDocument)) {
    roots.add(ownerDocument);
    new ContextRoot().attach(ownerDocument.documentElement);
  }
}

function providerFor<Value>(
  host: HTMLElement,
  context: Context<unknown, Value>,
): ProviderEntry | undefined {
  return providers.get(host)?.get(context);
}

/** Notifies subscribers that the provided object changed in place. */
export function notifyContext<Value>(host: HTMLElement, context: Context<unknown, Value>): void {
  providerFor(host, context)?.updateObservers();
}

/** Removes a context from `host`; subscribers fall back to a more distant provider. */
export function clearContext<Value>(host: HTMLElement, context: Context<unknown, Value>): void {
  const provider = providerFor(host, context);
  if (provider !== undefined) {
    providers.get(host)?.delete(context);
    provider.retire();
  }
}

/** Provider-side handle for updating or retiring a context. */
export interface ContextProviderHandle<Value> {
  /** Publish a changed value. */
  readonly setValue: (value: Value) => void;
  /** Notify subscribers of in-place state changes. */
  readonly notify: () => void;
  /** Remove the context and invalidate subscribers. */
  readonly clear: () => void;
}

/** Publishes a context value on `host` and answers descendant requests. */
export function provideContext<Value>(
  host: HTMLElement,
  context: Context<unknown, Value>,
  value: Value,
): ContextProviderHandle<Value> {
  const handle: ContextProviderHandle<Value> = {
    setValue: (next) => {
      provideContext(host, context, next);
    },
    notify: () => {
      notifyContext(host, context);
    },
    clear: () => {
      clearContext(host, context);
    },
  };
  const existing = providerFor(host, context);
  if (existing === undefined) {
    ensureRoot(host);
    let byContext = providers.get(host);
    if (byContext === undefined) {
      byContext = new Map();
      providers.set(host, byContext);
    }
    byContext.set(context, new QuiContextProvider(host, context, value));
  } else {
    existing.setValue(value);
  }
  return handle;
}

/** Synchronous one-shot read, used by imperative consumers. */
export function consumeOnce<Value>(
  host: HTMLElement,
  context: Context<unknown, Value>,
): Value | undefined {
  let value: Value | undefined;
  host.dispatchEvent(
    new ContextEvent(
      context,
      host,
      (next) => {
        value = next;
      },
      false,
    ),
  );
  return value;
}

/** Keeps one-shot callbacks alive while `ContextRoot` holds them only weakly. */
const pendingOnce = new WeakMap<Element, Set<ContextCallback<never>>>();

/**
 * Fires a request. `ContextRoot` only queues subscribing requests, so a
 * one-shot request subscribes and unsubscribes after its first answer; that
 * lets a late provider answer it too.
 */
export function requestContext<Value>(
  host: HTMLElement,
  context: Context<unknown, Value>,
  receive: ContextCallback<Value | undefined>,
  subscribe: boolean,
): void {
  ensureRoot(host);
  if (subscribe) {
    host.dispatchEvent(new ContextEvent(context, host, receive, true));
    return;
  }
  let pending = pendingOnce.get(host);
  if (pending === undefined) {
    pending = new Set();
    pendingOnce.set(host, pending);
  }
  const once: ContextCallback<Value> = (value, unsubscribe) => {
    unsubscribe?.();
    pending.delete(once);
    receive(value);
  };
  pending.add(once);
  host.dispatchEvent(new ContextEvent(context, host, once, true));
}
