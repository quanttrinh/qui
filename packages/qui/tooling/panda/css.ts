/// <reference types="node" />
import { parse } from "postcss";

/** Panda's stylesheet with its root layer order split into individual statements. */
export interface SplitLayerOrder {
  css: string;
  /** Individual `@layer name;` statements, in Panda's order. */
  layerOrder: string;
}

/** Consumers' Panda plugins replace a combined `@layer` statement with their own CSS, so split it. */
export function splitLayerOrder(
  css: string,
  isPandaLayerStatement: (statement: string) => boolean,
): SplitLayerOrder {
  const root = parse(css);
  let layerOrder = "";

  // `each` tolerates removing the current node.
  root.each((node) => {
    if (
      node.type === "atrule" &&
      node.name === "layer" &&
      node.nodes === undefined &&
      isPandaLayerStatement(`@layer ${node.params};`)
    ) {
      layerOrder = node.params
        .split(",")
        .map((name) => `@layer ${name.trim()};`)
        .join("");
      node.remove();
    }
  });

  if (layerOrder === "") {
    return { css, layerOrder };
  }
  root.prepend(layerOrder);
  return { css: root.toString(), layerOrder };
}
