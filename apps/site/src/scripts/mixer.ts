import { ready } from "./ready";

type ListControl = HTMLQuiAccordionElement | HTMLQuiSelectElement;

/** Lists have no attribute for their value, so it is set here and kept up to date. */
async function manageValue(control: ListControl | null, value: string[]): Promise<void> {
  if (control === null) {
    return;
  }
  await ready(control);
  control.value = value;
  control.addEventListener("valuechange", (event) => {
    if (event.target === control) {
      control.value = (event as CustomEvent<{ value: string[] }>).detail.value;
    }
  });
}

export function setUpMixer(): void {
  const form = document.querySelector<HTMLFormElement>("#scene");
  const save = document.querySelector<HTMLQuiButtonElement>("#save");
  const status = document.querySelector("#status");
  const rate = document.querySelector<HTMLQuiSelectElement>("#rate");
  const dialog = document.querySelector<HTMLQuiDialogElement>("#reset");

  void manageValue(document.querySelector<HTMLQuiAccordionElement>("#channels"), ["vocal"]);
  void manageValue(rate, ["48000"]);

  function setChanged(changed: boolean): void {
    if (save !== null) {
      save.disabled = !changed;
    }
    if (status !== null) {
      status.textContent = changed ? "Unsaved changes" : "Nothing to save";
    }
  }

  for (const type of ["valuechange", "checkedchange"]) {
    form?.addEventListener(type, (event) => {
      // Tabs and accordions emit `valuechange` too, but are not form controls.
      if (event.target instanceof Element && event.target.hasAttribute("name")) {
        setChanged(true);
      }
    });
  }

  save?.addEventListener("click", () => {
    setChanged(false);
  });

  document.querySelector("#confirm-reset")?.addEventListener("click", () => {
    form?.reset();
    if (rate !== null) {
      rate.value = ["48000"];
    }
    setChanged(false);
    void dialog?.close();
  });
}
