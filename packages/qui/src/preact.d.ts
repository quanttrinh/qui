import type { HTMLAttributes } from "preact";

import type { JSX as StencilJSX } from "./components";

type Tag = keyof StencilJSX.IntrinsicElements & keyof HTMLElementTagNameMap;

/** The variants of required props that only accept Stencil's `attr:` form are left out. */
type SupportedVariant<Props> = Props extends unknown
  ? object extends Pick<Props, Extract<keyof Props, `attr:${string}`>>
    ? Props
    : never
  : never;

/** Preact 10 listens for the exact text after `on`, so `onValuechange` becomes `onvaluechange`. */
type PreactProps<Props> = {
  [
    Key in keyof Props as Key extends `${"attr" | "prop"}:${string}`
      ? never
      : Key extends `on${string}`
        ? Lowercase<Key>
        : Key
  ]: Props[Key];
};

type ElementProps<Name extends Tag> = PreactProps<
  SupportedVariant<StencilJSX.IntrinsicElements[Name]>
>;

type PreactElements = {
  [Name in Tag]: ElementProps<Name> &
    Omit<HTMLAttributes<HTMLElementTagNameMap[Name]>, keyof ElementProps<Name>>;
};

declare module "preact" {
  namespace JSX {
    interface IntrinsicElements extends PreactElements {}
  }
}
