import type { SvelteHTMLElements } from "svelte/elements";

import "@quanttrinh/qui/types/svelte";

export const accepted = [
  { value: "a", class: "wide" } satisfies SvelteHTMLElements["qui-radio"],
  {
    onvaluechange: (event) => event.detail.value.trim(),
  } satisfies SvelteHTMLElements["qui-input"],
];

export const rejected = [
  // @ts-expect-error -- `value` is required.
  {} satisfies SvelteHTMLElements["qui-radio"],
  // @ts-expect-error -- Not a variant.
  { variant: "loud" } satisfies SvelteHTMLElements["qui-button"],
  // @ts-expect-error -- Not a prop.
  { loud: true } satisfies SvelteHTMLElements["qui-button"],
  // @ts-expect-error -- Svelte would listen for `Valuechange`.
  { onValuechange: () => undefined } satisfies SvelteHTMLElements["qui-input"],
];
