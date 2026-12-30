import type { GlobalComponents } from "vue";

import "@quanttrinh/qui/types/vue";

type Props<Name extends keyof GlobalComponents> = InstanceType<GlobalComponents[Name]>["$props"];

export const accepted = [
  { value: "a", class: "wide" } satisfies Props<"qui-radio">,
  { onValuechange: (event) => event.detail.value.trim() } satisfies Props<"qui-input">,
];

export const rejected = [
  // @ts-expect-error -- `value` is required.
  {} satisfies Props<"qui-radio">,
  // @ts-expect-error -- Not a variant.
  { variant: "loud" } satisfies Props<"qui-button">,
  // @ts-expect-error -- Not a prop.
  { loud: true } satisfies Props<"qui-button">,
];
