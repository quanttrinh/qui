import type { HTMLAttributes } from "svelte/elements";

import type { LowercaseEventProps, Tag, WithElementProps } from "./elements";

type SvelteElements = {
  [Name in Tag]: WithElementProps<
    LowercaseEventProps<Name>,
    HTMLAttributes<HTMLElementTagNameMap[Name]>
  >;
};

declare module "svelte/elements" {
  interface SvelteHTMLElements extends SvelteElements {}
}
