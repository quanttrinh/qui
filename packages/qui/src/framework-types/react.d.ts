import type { DetailedHTMLProps, HTMLAttributes } from "react";

import type { LowercaseEventProps, Tag, WithElementProps } from "./elements";

type ReactElements = {
  [Name in Tag]: WithElementProps<
    LowercaseEventProps<Name>,
    DetailedHTMLProps<HTMLAttributes<HTMLElementTagNameMap[Name]>, HTMLElementTagNameMap[Name]>
  >;
};

declare module "react" {
  namespace JSX {
    interface IntrinsicElements extends ReactElements {}
  }
}
