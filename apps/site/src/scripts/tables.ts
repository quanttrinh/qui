function headingOf(table: Element): string {
  let element = table.previousElementSibling;
  while (element !== null && !element.matches("h2, h3")) {
    element = element.previousElementSibling;
  }
  return element?.textContent ?? "Table";
}

/** Safari does not make scrolling areas focusable, so a keyboard could not scroll a wide table. */
export function setUpTables(): void {
  const observer = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      if (target.scrollWidth > target.clientWidth) {
        target.setAttribute("tabindex", "0");
        target.setAttribute("role", "group");
        target.setAttribute("aria-label", headingOf(target));
      } else {
        for (const name of ["tabindex", "role", "aria-label"]) {
          target.removeAttribute(name);
        }
      }
    }
  });
  for (const table of document.querySelectorAll(".prose .table")) {
    observer.observe(table);
  }
}
