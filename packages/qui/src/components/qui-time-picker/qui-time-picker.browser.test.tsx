import { describe, expect, h, it, render } from "@stencil/vitest";
import { userEvent } from "vitest/browser";

import { queryHost, queryPartIn, resolveHost } from "../../../tests/test-utils/component";
import { expectFocusedDeep, pointerDown } from "../../../tests/test-utils/interactions";

const SPACE = "\u00A0";

interface Parts {
  host: HTMLQuiTimePickerElement;
  text: HTMLInputElement;
  trigger: HTMLButtonElement;
}

function parts(root: HTMLElement): Parts {
  const host = resolveHost<HTMLQuiTimePickerElement>(root, "qui-time-picker");
  return {
    host,
    text: queryPartIn<HTMLInputElement>(host, "input"),
    trigger: queryPartIn<HTMLButtonElement>(host, "picker-trigger"),
  };
}

function isOpen({ trigger }: Parts): boolean {
  return trigger.getAttribute("aria-expanded") === "true";
}

/** The part and text of the focused cell, such as `hour 09`. */
function focusedCell(host: HTMLElement): string {
  const active = host.shadowRoot?.activeElement;
  return `${active?.part.value} ${active?.textContent}`;
}

async function openTimes(root: HTMLElement): Promise<Parts> {
  const elements = parts(root);
  await userEvent.click(elements.trigger);
  await expect.poll(() => elements.host.shadowRoot?.activeElement?.part.value).toBe("hour");
  return elements;
}

function cell(host: HTMLElement, part: string, label: string): HTMLButtonElement {
  const cells = host.shadowRoot?.querySelectorAll<HTMLButtonElement>(`[part="${part}"]`) ?? [];
  const match = Array.from(cells).find(({ textContent }) => textContent === label);
  if (match === undefined) {
    throw new Error(`No ${part} ${label}`);
  }
  return match;
}

function selected(host: HTMLElement): (string | null)[] {
  const cells = host.shadowRoot?.querySelectorAll('[aria-selected="true"]') ?? [];
  return Array.from(cells, ({ textContent }) => textContent);
}

describe("qui-time-picker typing", () => {
  it.each([
    ["en-GB", "1430", "14:30", "14:30"],
    ["en-US", "0230p", `02:30${SPACE}PM`, "14:30"],
    ["en-US", "1200a", `12:00${SPACE}AM`, "00:00"],
  ])("masks typed text in %s and submits the plain time", async (locale, typed, value, plain) => {
    const { root, spyOnEvent } = await render(
      <form>
        <qui-time-picker name="start" timeLocale={locale} />
      </form>,
    );
    const spy = spyOnEvent("valuechange");
    const { text } = parts(root);

    await userEvent.type(text, typed);

    expect(text.value).toBe(value);
    expect(spy.lastEvent?.detail).toEqual({ value: plain, formattedValue: value });
    expect(new FormData(resolveHost<HTMLFormElement>(root, "form")).get("start")).toBe(plain);
  });

  it("keeps the afternoon of a pasted plain time", async () => {
    const { root } = await render(<qui-time-picker timeLocale="en-US" />);
    const { text } = parts(root);
    text.focus();

    // A browser inserts the text between these two events, and the mask then corrects it.
    const paste = { bubbles: true, data: "14:30", inputType: "insertFromPaste" };
    text.dispatchEvent(new InputEvent("beforeinput", { ...paste, cancelable: true }));
    text.value = "14:30";
    text.dispatchEvent(new InputEvent("input", paste));

    expect(text.value).toBe(`02:30${SPACE}PM`);
  });

  it("changes the part under the caret with the arrow keys", async () => {
    const { root } = await render(<qui-time-picker timeLocale="en-GB" value="09:30" />);
    const { text } = parts(root);
    text.focus();
    text.setSelectionRange(0, 0);

    await userEvent.keyboard("{ArrowUp}");

    expect(text.value).toBe("10:30");
  });

  it("restores the default time on reset", async () => {
    const { root } = await render(
      <form>
        <qui-time-picker timeLocale="en-US" defaultValue="18:00" />
      </form>,
    );
    const { text } = parts(root);
    await userEvent.fill(text, "");

    resolveHost<HTMLFormElement>(root, "form").reset();

    expect(text.value).toBe(`06:00${SPACE}PM`);
  });

  it("rewrites the time when the locale changes", async () => {
    const { root, setProps } = await render(<qui-time-picker timeLocale="en-GB" value="18:00" />);

    await setProps({ timeLocale: "en-US" });

    expect(parts(root).text.value).toBe(`06:00${SPACE}PM`);
  });
});

describe("qui-time-picker popup", () => {
  it("opens on the typed time, scrolled into view", async () => {
    const { root } = await render(<qui-time-picker timeLocale="en-GB" value="18:45" />);

    const { host } = await openTimes(root);

    expect(focusedCell(host)).toBe("hour 18");
    expect(selected(host)).toEqual(["18", "45"]);
    for (const part of ["hour", "minute"]) {
      const label = part === "hour" ? "18" : "45";
      const box = cell(host, part, label).getBoundingClientRect();
      const list = cell(host, part, label).parentElement?.getBoundingClientRect();
      expect(box.top).toBeGreaterThanOrEqual(list?.top ?? Infinity);
      expect(box.bottom).toBeLessThanOrEqual(list?.bottom ?? 0);
    }
  });

  it("shows an arrow on each side with more to scroll to, and scrolls three rows", async () => {
    const { root } = await render(<qui-time-picker timeLocale="en-US" value="00:00" />);
    const { host } = await openTimes(root);
    const arrow = (part: string, label: string, to: string): HTMLElement | null | undefined =>
      cell(host, part, label).parentElement?.parentElement?.querySelector(`[data-to=${to}]`);
    const shown = (part: string, label: string): boolean[] =>
      ["start", "end"].map(
        (to) => arrow(part, label, to)?.checkVisibility({ visibilityProperty: true }) === true,
      );
    const list = cell(host, "hour", "12").parentElement;

    await expect.poll(() => shown("hour", "12")).toEqual([false, true]);
    expect(shown("day-period", "AM")).toEqual([false, false]);

    await userEvent.click(arrow("hour", "12", "end") ?? host);
    const row = cell(host, "hour", "03").offsetTop - cell(host, "hour", "12").offsetTop;
    await expect.poll(() => Math.round(list?.scrollTop ?? 0)).toBe(row);
    expect(shown("hour", "12")).toEqual([true, true]);
    expect(focusedCell(host)).toBe("hour 12");

    list?.scrollTo({ top: list.scrollHeight, behavior: "instant" });
    await expect.poll(() => shown("hour", "12")).toEqual([true, false]);
  });

  it("opens at the very top on the second row, for any text size", async () => {
    document.documentElement.style.fontSize = "14px";
    try {
      const { root } = await render(<qui-time-picker timeLocale="en-US" value="01:00" />);
      const { host } = await openTimes(root);
      expect(cell(host, "hour", "01").parentElement?.scrollTop).toBe(0);
    } finally {
      document.documentElement.style.fontSize = "";
    }
  });

  it("names the columns in the language of the locale", async () => {
    const { root } = await render(<qui-time-picker timeLocale="fr-FR" />);
    const { host } = await openTimes(root);
    const lists = host.shadowRoot?.querySelectorAll('[role="listbox"]') ?? [];
    expect(Array.from(lists, (list) => list.getAttribute("aria-label"))).toEqual([
      "heure",
      "minute",
    ]);
  });

  it("writes each pick straight away and stays open", async () => {
    const { root, spyOnEvent } = await render(
      <qui-time-picker timeLocale="en-US" defaultValue="09:30" />,
    );
    const spy = spyOnEvent("valuechange");
    const elements = await openTimes(root);
    const { host, text } = elements;

    await userEvent.click(cell(host, "hour", "11"));
    expect(text.value).toBe(`11:30${SPACE}AM`);
    await userEvent.click(cell(host, "minute", "45"));
    expect(text.value).toBe(`11:45${SPACE}AM`);
    await userEvent.click(cell(host, "day-period", "PM"));
    expect(text.value).toBe(`11:45${SPACE}PM`);

    expect(spy).toHaveReceivedEventTimes(3);
    await expect.poll(() => selected(host)).toEqual(["11", "45", "PM"]);
    expect(isOpen(elements)).toBe(true);
  });

  it("fills an empty input with a whole hour", async () => {
    const { root } = await render(<qui-time-picker timeLocale="en-GB" />);
    const { host, text } = await openTimes(root);
    expect(selected(host)).toEqual([]);

    await userEvent.click(cell(host, "hour", "20"));

    expect(text.value).toBe("20:00");
  });

  it("moves in and between the columns with the keyboard", async () => {
    const { root } = await render(<qui-time-picker timeLocale="en-US" value="09:30" />);
    const { host, text, trigger } = await openTimes(root);

    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect(focusedCell(host)).toBe("hour 10");
    expect(text.value).toBe(`10:30${SPACE}AM`);
    await userEvent.keyboard("{ArrowRight}");
    expect(focusedCell(host)).toBe("minute 30");
    await userEvent.keyboard("{End}");
    expect(focusedCell(host)).toBe("minute 55");
    await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowDown} ");
    expect(focusedCell(host)).toBe("day-period PM");
    expect(text.value).toBe(`10:30${SPACE}PM`);

    await userEvent.keyboard("{Escape}");
    expectFocusedDeep(trigger);
  });

  it("puts AM and PM first in right-to-left pages", async () => {
    const { root } = await render(
      <div dir="rtl">
        <qui-time-picker timeLocale="en-US" value="09:30" />
      </div>,
    );
    const { host } = await openTimes(root);

    await userEvent.keyboard("{ArrowLeft}");

    expect(focusedCell(host)).toBe("day-period AM");
  });

  it("offers only times in the range", async () => {
    const { root } = await render(
      <qui-time-picker timeLocale="en-GB" value="10:00" min="09:20" max="17:00" />,
    );
    const { host, text } = await openTimes(root);
    expect(cell(host, "hour", "08").disabled).toBe(true);
    expect(cell(host, "hour", "18").disabled).toBe(true);

    await userEvent.keyboard("{Home}{Enter}");

    expect(text.value).toBe("09:20");
    await expect.poll(() => cell(host, "minute", "15").disabled).toBe(true);
  });

  it("changes the minutes on offer", async () => {
    const { root } = await render(<qui-time-picker minuteStep={15} />);
    const { host } = await openTimes(root);
    expect(host.shadowRoot?.querySelectorAll('[part="minute"]').length).toBe(4);
  });

  it("closes on an outside press and when Tab leaves", async () => {
    const { root } = await render(
      <div>
        <qui-time-picker />
        <button type="button">After</button>
      </div>,
    );
    const elements = await openTimes(root);
    pointerDown(document.body);
    await expect.poll(() => isOpen(elements)).toBe(false);

    await openTimes(root);
    queryHost<HTMLButtonElement>(root, "button").focus();
    await expect.poll(() => isOpen(elements)).toBe(false);
  });

  it("cannot be opened while disabled or read-only", async () => {
    const { root, setProps } = await render(<qui-time-picker disabled />);
    const { trigger } = parts(root);
    expect(trigger.disabled).toBe(true);

    await setProps({ disabled: false, readOnly: true });
    expect(trigger.disabled).toBe(true);
  });
});

describe("qui-time-picker validity", () => {
  it("checks the range with the browser's own rules", async () => {
    const { root, setProps } = await render(
      <qui-time-picker value="10:00" min="09:00" max="17:00" />,
    );
    const { host } = parts(root);
    expect(host.matches(":valid")).toBe(true);

    await setProps({ value: "18:00" });
    expect(host.matches(":invalid")).toBe(true);

    await setProps({ min: "17:30", max: "02:00" });
    expect(host.matches(":valid")).toBe(true);
  });

  it("reports a time without AM or PM after editing", async () => {
    const { root } = await render(<qui-time-picker timeLocale="en-US" />);
    const { host, text } = parts(root);

    await userEvent.type(text, "0230");
    expect(text.value).toBe("02:30");
    expect(host.matches(":valid")).toBe(true);

    text.blur();
    expect(host.matches(":invalid")).toBe(true);
  });

  it("requires a time only when asked", async () => {
    const { root, setProps } = await render(<qui-time-picker />);
    const { host } = parts(root);
    expect(host.matches(":valid")).toBe(true);

    await setProps({ required: true });
    expect(host.matches(":invalid")).toBe(true);
  });
});

describe("qui-time-picker names", () => {
  it("names the button and the popup after the field", async () => {
    const { root, waitForChanges } = await render(
      <qui-field>
        <qui-field-label>Starts at</qui-field-label>
        <qui-time-picker />
      </qui-field>,
    );
    const host = queryHost(root, "qui-time-picker");
    const trigger = queryPartIn(host, "picker-trigger");
    trigger.click();
    await waitForChanges();

    const label = queryHost(root, "qui-field-label");
    expect(trigger.ariaLabelledByElements).toEqual([label]);
    expect(queryPartIn(host, "times").ariaLabelledByElements).toEqual([label]);
  });

  it("uses the browser's word for an hour without a field", async () => {
    const { root } = await render(<qui-time-picker timeLocale="vi" />);

    expect(queryPartIn(root, "picker-trigger")).toHaveAttribute("aria-label", "Giờ");
  });
});
