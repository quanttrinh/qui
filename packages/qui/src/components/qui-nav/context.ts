import { createContext } from "../shared/context";

export interface NavContext {
  readonly orientation: () => "horizontal" | "vertical";
  readonly isOverflowed: (element: Element) => boolean;
}

export const navContext = createContext<NavContext>();
