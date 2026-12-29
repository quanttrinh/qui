/** Replaces a native input's text as if the user had edited it. */
export function editText(input: HTMLInputElement, value: string): void {
  if (value === input.value) {
    return;
  }
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
}
