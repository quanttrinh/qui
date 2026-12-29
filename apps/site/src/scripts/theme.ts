import { ready } from "./ready";

const root = document.documentElement;

async function setTheme(source: string, isDark: boolean): Promise<void> {
  root.classList.toggle("dark", isDark);
  if (source === "") {
    root.style.cssText = "";
  } else {
    const { applyTheme } = await import("@quanttrinh/qui/theme");
    applyTheme({ source, dark: isDark });
  }
  // The layout's inline script restores this before the first paint.
  localStorage.setItem("theme", JSON.stringify({ source, dark: isDark, css: root.style.cssText }));
}

export async function setUpThemePanel(): Promise<void> {
  const accents = document.querySelector<HTMLQuiRadioGroupElement>("#accent");
  const dark = document.querySelector<HTMLQuiSwitchElement>("#dark");
  const button = document.querySelector<HTMLElement>("#theme-button");
  const popover = document.querySelector<HTMLQuiPopoverElement>("#theme-popover");

  if (accents !== null && dark !== null && button !== null && popover !== null) {
    const saved = JSON.parse(localStorage.getItem("theme") ?? "{}") as { source?: string };
    let source = saved.source ?? "";
    await Promise.all([ready(accents), ready(dark)]);
    accents.value = source;
    dark.checked = root.classList.contains("dark");

    accents.addEventListener("valuechange", (event) => {
      source = event.detail.value ?? "";
      accents.value = source;
      void setTheme(source, root.classList.contains("dark"));
    });
    dark.addEventListener("checkedchange", (event) => {
      dark.checked = event.detail.checked;
      void setTheme(source, event.detail.checked);
    });
    button.addEventListener("click", () => {
      popover.open = !popover.open;
    });
    popover.addEventListener("dismiss", () => {
      popover.open = false;
    });
  }
}
