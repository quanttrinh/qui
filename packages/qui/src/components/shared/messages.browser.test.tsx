import { describe, expect, h, it, render } from "@stencil/vitest";
import { afterEach, beforeAll } from "vitest";

import type { Messages } from "../../utilities/messages";

import { queryHost, queryPartIn } from "../../../tests/test-utils/component";
import { registerMessages } from "../../utilities/messages";

const VIETNAMESE: Messages = {
  increment: "Tăng",
  decrement: "Giảm",
  showPassword: "Hiện mật khẩu",
  toggleOptions: "Mở danh sách",
  chooseDate: "Chọn ngày",
  selectOption: "Chọn một mục",
  noOptions: "Không có mục nào",
  noResults: "Không có kết quả",
  loading: "Đang tải…",
  options: (count) => `${count} lựa chọn`,
  results: (count) => `${count} kết quả`,
  invalid: "Không hợp lệ",
  valueMissing: ({ type }) => (type === "checkbox" ? "Hãy đánh dấu ô này." : "Hãy điền mục này."),
  badInput: "Chưa đầy đủ.",
  rangeUnderflow: ({ min, type }) => `Từ ${min} trở lên (${type}).`,
  tooShort: ({ length, minLength }) => `Cần ${minLength} ký tự, mới có ${length}.`,
};

/** A form reports these, but does not expose them. */
function messageOf(root: HTMLElement, tag: string): string {
  const host = root.localName === tag ? root : queryHost(root, tag);
  return (Reflect.get(host, "internals") as ElementInternals).validationMessage;
}

describe("registered messages", () => {
  const { lang } = document.documentElement;

  beforeAll(() => {
    registerMessages("vi", VIETNAMESE);
  });

  afterEach(() => {
    document.documentElement.lang = lang;
  });

  it.each([
    ["qui-number-input", "increment-trigger", {}, "Tăng", "Increment"],
    ["qui-number-input", "decrement-trigger", {}, "Giảm", "Decrement"],
    [
      "qui-input",
      "visibility-trigger",
      { inputType: "password" },
      "Hiện mật khẩu",
      "Show password",
    ],
    ["qui-combobox", "trigger", {}, "Mở danh sách", "Toggle options"],
    ["qui-date-picker", "picker-trigger", {}, "Chọn ngày", "Choose date"],
  ])("names %s's %s in the page's language", async (tag, part, props, vietnamese, english) => {
    document.documentElement.lang = "vi-VN";
    const { root } = await render(h(tag, props));
    expect(queryPartIn(root, part)).toHaveAttribute("aria-label", vietnamese);

    // A language the app has not registered.
    document.documentElement.lang = "fr";
    const { root: other } = await render(h(tag, props));
    expect(queryPartIn(other, part)).toHaveAttribute("aria-label", english);
  });

  it("words the state of a list, and lets an attribute win", async () => {
    document.documentElement.lang = "vi";
    const { root, setProps } = await render(
      <qui-select open items={[{ disabled: false, label: "Táo", value: "a" }]} />,
    );
    const status = (): string | null | undefined =>
      root.shadowRoot?.querySelector("output")?.textContent;
    expect(queryPartIn(root, "value-text").textContent).toBe("Chọn một mục");
    expect(status()).toBe("1 lựa chọn");

    await setProps({ items: [] });
    expect(status()).toBe("Không có mục nào");

    await setProps({ emptyText: "Hết chỗ", placeholder: "Chọn phòng" });
    expect(status()).toBe("Hết chỗ");
    expect(queryPartIn(root, "value-text").textContent).toBe("Chọn phòng");
  });

  it.each([
    ["qui-input", { required: true }, "Hãy điền mục này."],
    ["qui-textarea", { required: true }, "Hãy điền mục này."],
    ["qui-select", { required: true }, "Hãy điền mục này."],
    ["qui-radio-group", { required: true }, "Hãy điền mục này."],
    ["qui-checkbox", { required: true }, "Hãy đánh dấu ô này."],
    ["qui-number-input", { min: 5, value: 2 }, "Từ 5 trở lên (number)."],
    [
      "qui-date-picker",
      { min: "2026-05-01", value: "2026-01-01" },
      "Từ 2026-05-01 trở lên (date).",
    ],
    ["qui-date-picker", { dateLocale: "en-GB", value: "31/02/2026" }, "Chưa đầy đủ."],
    ["qui-input", { invalid: true }, "Không hợp lệ"],
  ])("words what is wrong with %s %o", async (tag, props, message) => {
    document.documentElement.lang = "vi";
    const { root } = await render(h(tag, props));
    expect(messageOf(root, tag)).toBe(message);
  });

  it("leaves other messages to the browser", async () => {
    const native = document.createElement("input");
    native.type = "number";
    native.max = "5";
    native.value = "9";
    document.documentElement.lang = "vi";

    const { root } = await render(<qui-number-input max={5} value={9} />);

    expect(messageOf(root, "qui-number-input")).toBe(native.validationMessage);
    expect(native.validationMessage).not.toBe("");
  });

  it("prefers the field's error text", async () => {
    document.documentElement.lang = "vi";
    const { root, waitForChanges } = await render(
      <qui-field invalid>
        <qui-input />
        <qui-field-error-text>Đã có người dùng</qui-field-error-text>
      </qui-field>,
    );
    await waitForChanges();
    expect(messageOf(root, "qui-input")).toBe("Đã có người dùng");
  });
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
