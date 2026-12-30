import "@quanttrinh/qui/types/react";

export const accepted = [
  <qui-radio key="radio" value="a" className="wide" />,
  <qui-input key="input" onvaluechange={(event) => event.detail.value.trim()} />,
];

export const rejected = [
  // @ts-expect-error -- `value` is required.
  <qui-radio key="required" />,
  // @ts-expect-error -- Not a variant.
  <qui-button key="variant" variant="loud" />,
  // @ts-expect-error -- Not a prop.
  <qui-button key="prop" loud />,
  // @ts-expect-error -- React would listen for `Valuechange`.
  <qui-input key="event" onValuechange={() => undefined} />,
];
