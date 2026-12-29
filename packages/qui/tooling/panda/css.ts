/// <reference types="node" />
import { parse } from "postcss";

/** Panda's stylesheet with its root layer order split into individual statements. */
export interface SplitLayerOrder {
  css: string;
  /** Individual `@layer name;` statements, in Panda's order. */
  layerOrder: string;
}

/**
 * Splits Panda's root layer order statement into individual declarations.
 *
 * A consumer's Panda PostCSS plugin replaces any statement it recognises as
 * its own (`isPandaLayerStatement`, backed by Panda's compiler) with that
 * consumer's stylesheet. Individual `@layer reset;` statements establish the
 * same order without matching. Nested recipe declarations are left intact so
 * their sublayer precedence is preserved.
 */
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
