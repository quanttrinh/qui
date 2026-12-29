function fields(root: HTMLFormElement): HTMLQuiFieldElement[] {
  return [...root.querySelectorAll("qui-field")];
}

/** The components are form-associated, so `:invalid` reflects the browser's own validation. */
function validate(field: HTMLQuiFieldElement): boolean {
  field.invalid = field.querySelector(":invalid") !== null;
  return !field.invalid;
}

export function setUpEventForm(): void {
  const form = document.querySelector<HTMLFormElement>("#event");
  const dialog = document.querySelector<HTMLQuiDialogElement>("#done");
  const summary = document.querySelector("#summary");

  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const invalidFields = fields(form).filter((field) => !validate(field));
    if (invalidFields.length > 0) {
      const control = invalidFields[0]?.querySelector<HTMLQuiInputElement>(":invalid");
      void control?.focusControl();
      return;
    }
    const data = new FormData(form);
    const text = (name: string): string => {
      const value = data.get(name);
      return typeof value === "string" ? value : "";
    };
    const date = new Date(`${text("date")}T00:00`).toLocaleDateString(undefined, {
      dateStyle: "long",
    });
    if (summary !== null) {
      summary.textContent = `“${text("name")}” on ${date}, for ${text("guests")} guests.`;
    }
    void dialog?.show();
  });

  // An error clears on the next edit, and is checked again on submit.
  for (const type of ["valuechange", "checkedchange"]) {
    form?.addEventListener(type, (event) => {
      const field = event.target instanceof Element ? event.target.closest("qui-field") : null;
      if (field !== null) {
        field.invalid = false;
      }
    });
  }

  form?.addEventListener("reset", () => {
    for (const field of fields(form)) {
      field.invalid = false;
    }
  });
}
