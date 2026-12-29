import { STYLESHEET_SELECTOR } from "../../src/utilities/internal";
import { shadowOf } from "./shadow";

/** Selector Stencil uses for the stylesheet it injects into a shadow root. */
const SHADOW_STYLES_SELECTOR = STYLESHEET_SELECTOR;

async function waitForLink(link: HTMLLinkElement): Promise<void> {
  if (link.sheet !== null) {
    return;
  }

  await new Promise<void>((resolve) => {
    link.addEventListener(
      "load",
      () => {
        resolve();
      },
      { once: true },
    );
    link.addEventListener(
      "error",
      () => {
        resolve();
      },
      { once: true },
    );
  });
}

export async function nextFrame(): Promise<void> {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });
}

export async function settle(ms: number): Promise<void> {
  await new Promise<void>((resolve) => {
    setTimeout(() => {
      resolve();
    }, ms);
  });
}

/** Waits until every injected stylesheet in `host`'s shadow root has loaded. */
export async function waitForShadowStyles(host: Element): Promise<void> {
  const links = [...shadowOf(host).querySelectorAll<HTMLLinkElement>(SHADOW_STYLES_SELECTOR)];
  await Promise.all(
    links.map(async (link) => {
      await waitForLink(link);
    }),
  );
  await nextFrame();
}
