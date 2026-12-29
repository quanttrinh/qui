import { ready } from "./ready";

const root = document.documentElement;

function setTheme(source: string, isDark: boolean): void {
  root.classList.toggle("dark", isDark);
  root.style.setProperty("--qui-seed", source);
  // The layout's inline script restores this before the first paint.
  localStorage.setItem("theme", JSON.stringify({ source, dark: isDark }));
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
      setTheme(source, root.classList.contains("dark"));
    });
    dark.addEventListener("checkedchange", (event) => {
      dark.checked = event.detail.checked;
      setTheme(source, event.detail.checked);
    });
    const show = (open: boolean): void => {
      popover.open = open;
      button.setAttribute("expanded", String(open));
    };
    show(false);
    button.addEventListener("click", () => {
      show(!popover.open);
    });
    popover.addEventListener("dismiss", () => {
      show(false);
    });
  }
}
