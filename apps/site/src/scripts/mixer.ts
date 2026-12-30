export function setUpMixer(): void {
  const form = document.querySelector<HTMLFormElement>("#scene");
  const save = document.querySelector<HTMLQuiButtonElement>("#save");
  const status = document.querySelector("#status");
  const dialog = document.querySelector<HTMLQuiDialogElement>("#reset");

  function setChanged(changed: boolean): void {
    if (save !== null) {
      save.disabled = !changed;
    }
    if (status !== null) {
      status.textContent = changed ? "Unsaved changes" : "Nothing to save";
    }
  }

  for (const type of ["valuechange", "checkedchange"]) {
    form?.addEventListener(type, () => {
      setChanged(true);
    });
  }

  save?.addEventListener("click", () => {
    setChanged(false);
  });

  document.querySelector("#confirm-reset")?.addEventListener("click", () => {
    form?.reset();
    setChanged(false);
    void dialog?.close();
  });
}
