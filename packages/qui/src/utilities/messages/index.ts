import type { Messages } from "../internal/messages.js";

import { setMessages } from "../internal/messages.js";

export type { Messages, ValidationDetails } from "../internal/messages.js";

/** Sets qui's words for pages in this language. Call it before the components render. */
export function registerMessages(locale: string, messages: Messages): void {
  setMessages(locale, messages);
}
