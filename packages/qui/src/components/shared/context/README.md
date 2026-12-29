# Context

Event-based data passing from an ancestor to descendants, following the
[Web Components CG context protocol](https://github.com/webcomponents-cg/community-protocols/blob/main/proposals/context.md).
The protocol itself comes from [`@lit/context`](https://lit.dev/docs/data/context/):
its `ContextProvider`, `ContextRoot` (late providers) and `ContextEvent`. `registry.ts`
adds the two things it lacks: retiring a provider so its subscribers fall back to a
more distant one, and letting late providers answer one-shot requests.

## Role

Shared infrastructure for the six context families: field, tabs, radio group,
dialog, accordion, and accordion item. A provider answers `context-request`
events on its host; a part dispatches the event and receives a value through a
callback. No ancestor walk, shadow-root bridging, or value-level `subscribe`
method is needed — the browser's bubbling/composed events do that work.

## API

Public exports (package root):

| Member                                                            | Description                                                 |
| ----------------------------------------------------------------- | ----------------------------------------------------------- |
| `createContext<Value>()`                                          | Creates a unique typed key; an explicit key enables interop |
| `provideContext(host, key, value)`                                | Publishes a value; returns a `ContextProviderHandle`        |
| `consumeOnce(host, key)`                                          | Synchronous one-shot read for imperative consumers          |
| `ContextProviderHandle`                                           | `setValue(value)`, `notify()`, `clear()`                    |
| `ContextPartController`                                           | Part-side controller (from the controllers entry)           |
| `Context`, `ContextType`, `ContextCallback`, `ContextPartOptions` | Types for keys, callbacks, and parts                        |

Internal exports (used by controllers and family modules): `requestContext`,
`notifyContext`, and `clearContext`.

Each family defines only its key and value type in its own `context.ts`, for
example `fieldContext`.

## Protocol

| Event              | Fired by | Fields                                              |
| ------------------ | -------- | --------------------------------------------------- |
| `context-request`  | Consumer | `context`, `callback`, `subscribe`, `contextTarget` |
| `context-provider` | Provider | `context`, `contextTarget`                          |

Both events bubble and are composed, and keys match by strict equality. The
nearest provider answers. With `subscribe`, the callback runs again on each
change and receives an `unsubscribe` function as its second argument.

`ContextRoot` queues requests that no provider has answered. When a provider
appears, it announces itself with `context-provider` and answers them.

`clearContext` calls each subscriber with `undefined`, then repeats its request so
that a more distant provider can answer.

## Usage

Provider root:

```ts
private readonly provider = new ContextProviderController(this, myContext, () => this.context);

@Watch("value")
private syncContext(): void {
  this.provider.notify();
}
```

Part component:

```ts
private readonly part = new ContextPartController(this, {
  context: myContext,
  select: (context) => context?.value(),
});

render(): VNode {
  return <div>{this.part.selected}</div>;
}
```

## Lifecycle

- `ContextProviderController` provides on `hostConnected` and again on
  `hostWillLoad`, which answers parts that asked early. It clears the context on
  `hostDisconnected`.
- `ContextPartController` requests on `hostConnected` or `hostWillLoad`,
  whichever runs first. `hostDisconnected` unsubscribes and runs the `setup`
  teardown.
- Requests are synchronous: a connected provider answers during `dispatchEvent`.

## Notes

- Stencil coalesces renders, so provider notifications do not need a custom
  microtask batch. Parts can further filter updates with `select`, compared with `shallowEqual`.
- `ContextPartController.onNotify` forwards every notification, including ones
  filtered by `select`, so nested providers (e.g. accordion items) can wake
  their own subscribers.
- Context keys are plain values; the `__context__` property is a type-only
  brand and never exists at runtime.
