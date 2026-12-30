import type { AttributeProps, Tag, WithElementProps } from "./elements";

type AstroElements = {
  [Name in Tag]: WithElementProps<AttributeProps<Name>, astroHTML.JSX.HTMLAttributes>;
};

declare global {
  namespace astroHTML.JSX {
    interface DefinedIntrinsicElements extends AstroElements {}
  }
}
