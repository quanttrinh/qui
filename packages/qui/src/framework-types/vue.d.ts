import type { DefineComponent, HTMLAttributes } from "vue";

import type { ElementProps, Tag, WithElementProps } from "./elements";

type VueElements = {
  [Name in Tag]: DefineComponent<WithElementProps<ElementProps<Name>, HTMLAttributes>>;
};

declare module "vue" {
  interface GlobalComponents extends VueElements {}
}
