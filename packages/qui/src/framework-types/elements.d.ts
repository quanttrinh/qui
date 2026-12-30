import type { JSX as StencilJSX } from "../components";

export type Tag = keyof StencilJSX.IntrinsicElements & keyof HTMLElementTagNameMap;

/** The variants of required props that only accept Stencil's `attr:` form are left out. */
type SupportedVariant<Props> = Props extends unknown
  ? object extends Pick<Props, Extract<keyof Props, `attr:${string}`>>
    ? Props
    : never
  : never;

type PlainProps<Props> = {
  [Key in keyof Props as Key extends `${"attr" | "prop"}:${string}` ? never : Key]: Props[Key];
};

/** The props and events as Stencil names them, such as `onValuechange`. */
export type ElementProps<Name extends Tag> = PlainProps<
  SupportedVariant<StencilJSX.IntrinsicElements[Name]>
>;

/** For frameworks that listen for the exact text after `on`, `onValuechange` becomes `onvaluechange`. */
export type LowercaseEventProps<Name extends Tag> = {
  [
    Key in keyof ElementProps<Name> as Key extends `on${string}` ? Lowercase<Key> : Key
  ]: ElementProps<Name>[Key];
};

type KebabCase<Text extends string> = Text extends `${infer First}${infer Rest}`
  ? `${First extends Lowercase<First> ? First : `-${Lowercase<First>}`}${KebabCase<Rest>}`
  : Text;

/** Attributes are text, so `max="5"` is as good as `max={5}`. */
type AttributeValue<Value> = Value | (number extends Value ? `${number}` : never);

/** For templates that only write HTML, `headingLevel` becomes `heading-level`, without events. */
export type AttributeProps<Name extends Tag> = {
  [
    Key in keyof ElementProps<Name> as Key extends `on${string}` ? never : KebabCase<Key>
  ]: AttributeValue<ElementProps<Name>[Key]>;
};

/** The component's own props replace the framework's props of the same name. */
export type WithElementProps<Props, FrameworkProps> = Props & Omit<FrameworkProps, keyof Props>;
