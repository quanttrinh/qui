import { afterEach, describe, expect, it } from "vitest";

const CONTROLS = {
  "qui-checkbox": "",
  "qui-combobox": "",
  "qui-date-picker": "",
  "qui-input": "",
  "qui-number-input": "",
  "qui-otp-input": "",
  "qui-radio-group": '<qui-radio value="a">A</qui-radio>',
  "qui-select": "",
  "qui-slider": "",
  "qui-switch": "",
  "qui-textarea": "",
  "qui-time-picker": "",
  "qui-toggle-group": '<qui-toggle value="a">A</qui-toggle>',
};

type FocusableHost = HTMLElement & { focusControl: () => Promise<void> };

describe("focusControl", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it.each(Object.entries(CONTROLS))("focuses a %s that was just added", async (tag, content) => {
    document.body.innerHTML = `<qui-field><${tag}>${content}</${tag}></qui-field>`;
    const host = document.querySelector<FocusableHost>(tag);

    await host?.focusControl();

    expect(host?.matches(":focus-within")).toBe(true);
  });

  it("does nothing outside the page", async () => {
    const host = document.createElement("qui-input");

    await expect(host.focusControl()).resolves.toBeUndefined();
  });
});
