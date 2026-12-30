import { expect, h, it, render } from "@stencil/vitest";

import { queryPartIn } from "../../../tests/test-utils/component";

it.each([
  ["qui-number-input", "increment-trigger", "incrementLabel", {}],
  ["qui-number-input", "decrement-trigger", "decrementLabel", {}],
  ["qui-input", "visibility-trigger", "showPasswordLabel", { inputType: "password" }],
  ["qui-combobox", "trigger", "triggerLabel", {}],
])("lets the app name %s's %s", async (tag, part, prop, props) => {
  const { root, setProps } = await render(h(tag, props));
  const button = queryPartIn(root, part);
  expect(button.getAttribute("aria-label")).toBeTruthy();

  await setProps({ [prop]: "Nhãn" });

  expect(button).toHaveAttribute("aria-label", "Nhãn");
});

it("keeps the password button's name and changes its pressed state", async () => {
  const { root, waitForChanges } = await render(<qui-input inputType="password" />);
  const button = queryPartIn(root, "visibility-trigger");
  expect(button).toHaveAttribute("aria-pressed", "false");

  button.click();
  await waitForChanges();

  expect(button).toHaveAttribute("aria-pressed", "true");
  expect(button).toHaveAttribute("aria-label", "Show password");
});
