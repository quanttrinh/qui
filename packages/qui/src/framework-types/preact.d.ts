import type { HTMLAttributes } from "preact";

import type { LowercaseEventProps, Tag, WithElementProps } from "./elements";

type PreactElements = {
  [Name in Tag]: WithElementProps<
    LowercaseEventProps<Name>,
    HTMLAttributes<HTMLElementTagNameMap[Name]>
  >;
};

declare module "preact" {
  namespace JSX {
    interface IntrinsicElements extends PreactElements {}
  }
}
