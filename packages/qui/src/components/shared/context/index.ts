import type { Context } from "@lit/context";

import { createContext as createLitContext } from "@lit/context";

export type { Context, ContextCallback, ContextType } from "@lit/context";
export type { ContextProviderHandle } from "./registry";
export {
  clearContext,
  consumeOnce,
  notifyContext,
  provideContext,
  requestContext,
} from "./registry";

/** Creates a context key; defaults to a fresh symbol. */
export function createContext<Value>(
  key: unknown = Symbol("qui-context"),
): Context<unknown, Value> {
  return createLitContext<Value>(key);
}
