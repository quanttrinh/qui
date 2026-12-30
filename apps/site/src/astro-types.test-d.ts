type Elements = astroHTML.JSX.IntrinsicElements;

export const accepted = [
  { value: "a", class: "wide" } satisfies Elements["qui-radio"],
  { "heading-level": 2 } satisfies Elements["qui-accordion"],
  { "heading-level": "2" } satisfies Elements["qui-accordion"],
];

export const rejected = [
  // @ts-expect-error -- `value` is required.
  {} satisfies Elements["qui-radio"],
  // @ts-expect-error -- Not a variant.
  { variant: "loud" } satisfies Elements["qui-button"],
  // @ts-expect-error -- Not a number.
  { "heading-level": "two" } satisfies Elements["qui-accordion"],
  // @ts-expect-error -- Astro writes attributes, not props.
  { headingLevel: 2 } satisfies Elements["qui-accordion"],
  // @ts-expect-error -- Astro templates cannot handle events.
  { onvaluechange: () => undefined } satisfies Elements["qui-input"],
];
