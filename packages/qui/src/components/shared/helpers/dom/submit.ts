/** Elements in `form.elements` that do not count as fields. */
const NOT_FIELDS = new Set(["button", "fieldset", "hidden", "output", "reset"]);

function typeOf(element: Element): unknown {
  return "type" in element ? element.type : undefined;
}

/** Submits as Enter does in a native form: through its first submit button, or alone if it has one field. */
export function submitImplicitly(form: HTMLFormElement): void {
  const elements = Array.from(form.elements);
  const button = elements.find((element) => typeOf(element) === "submit");
  if (button instanceof HTMLElement) {
    button.click();
  } else if (elements.filter((element) => !NOT_FIELDS.has(String(typeOf(element)))).length === 1) {
    form.requestSubmit();
  }
}
