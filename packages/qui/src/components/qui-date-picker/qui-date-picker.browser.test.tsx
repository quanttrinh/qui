import { describe, expect, h, it, render } from "@stencil/vitest";
import { userEvent } from "vitest/browser";

import {
  queryControl,
  queryHost,
  queryPartIn,
  resolveHost,
} from "../../../tests/test-utils/component";
import { expectFocusedDeep, pointerDown } from "../../../tests/test-utils/interactions";

function parts(root: HTMLElement): {
  host: HTMLQuiDatePickerElement;
  text: HTMLInputElement;
  trigger: HTMLButtonElement;
} {
  const host = resolveHost<HTMLQuiDatePickerElement>(root, "qui-date-picker");
  return {
    host,
    text: queryPartIn<HTMLInputElement>(host, "input"),
    trigger: queryPartIn<HTMLButtonElement>(host, "picker-trigger"),
  };
}

function focusedLabel(host: HTMLElement): string | null | undefined {
  return host.shadowRoot?.activeElement?.getAttribute("aria-label");
}

function isOpen({ trigger }: { trigger: HTMLButtonElement }): boolean {
  return trigger.getAttribute("aria-expanded") === "true";
}

async function openCalendar(root: HTMLElement): Promise<ReturnType<typeof parts>> {
  const elements = parts(root);
  await userEvent.click(elements.trigger);
  await expect.poll(() => elements.host.shadowRoot?.activeElement?.part.value).toBe("day");
  return elements;
}

function dayButton(host: HTMLElement, label: string): HTMLButtonElement {
  return queryControl<HTMLButtonElement>(host, `[part="day"][aria-label="${label}"]`);
}

describe("qui-date-picker typing", () => {
  it("masks typed digits and reports the plain date", async () => {
    const { root, spyOnEvent } = await render(
      <form>
        <qui-date-picker name="start" dateLocale="en-GB" />
      </form>,
    );
    const spy = spyOnEvent("valuechange");
    const { text } = parts(root);
    expect(text.placeholder).toBe("dd/mm/yyyy");

    await userEvent.type(text, "31122026");

    expect(text.value).toBe("31/12/2026");
    expect(spy.lastEvent?.detail).toEqual({ value: "2026-12-31", formattedValue: "31/12/2026" });
    expect(new FormData(resolveHost<HTMLFormElement>(root, "form")).get("start")).toBe(
      "2026-12-31",
    );
  });

  it("accepts a pasted ISO date", async () => {
    const { root } = await render(<qui-date-picker dateLocale="en-US" />);
    const { text } = parts(root);
    text.focus();

    text.value = "2026-12-31";
    text.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertFromPaste" }));

    expect(text.value).toBe("12/31/2026");
  });

  it("changes the part under the caret with the arrow keys", async () => {
    const { root } = await render(<qui-date-picker dateLocale="en-GB" value="2026-12-30" />);
    const { text } = parts(root);
    text.focus();
    text.setSelectionRange(0, 0);

    await userEvent.keyboard("{ArrowUp}");

    expect(text.value).toBe("31/12/2026");
  });

  it("restores the default date on reset", async () => {
    const { root } = await render(
      <form>
        <qui-date-picker dateLocale="en-GB" defaultValue="2026-12-31" />
      </form>,
    );
    const { text } = parts(root);
    await userEvent.fill(text, "");
    expect(text.value).toBe("");

    resolveHost<HTMLFormElement>(root, "form").reset();

    expect(text.value).toBe("31/12/2026");
  });

  it("rewrites the date when the locale changes", async () => {
    const { root, setProps } = await render(
      <qui-date-picker dateLocale="en-GB" value="2026-12-31" />,
    );
    const { text } = parts(root);

    await setProps({ dateLocale: "en-US" });

    expect(text.value).toBe("12/31/2026");
    expect(text.placeholder).toBe("mm/dd/yyyy");
  });
});

describe("qui-date-picker calendar", () => {
  it("opens on the typed date and marks it", async () => {
    const { root } = await render(<qui-date-picker dateLocale="en-US" value="2026-12-31" />);

    const { host } = await openCalendar(root);

    expect(focusedLabel(host)).toBe("Thursday, December 31, 2026");
    const day = dayButton(host, "Thursday, December 31, 2026");
    expect(day.closest('[role="gridcell"]')?.getAttribute("aria-selected")).toBe("true");
    expect(host.shadowRoot?.querySelectorAll('[part="day"][tabindex="0"]').length).toBe(1);
  });

  it("writes the picked date, reports it once and returns focus", async () => {
    const { root, spyOnEvent } = await render(
      <qui-date-picker dateLocale="en-GB" defaultValue="2026-12-31" />,
    );
    const spy = spyOnEvent("valuechange");
    // Browsers differ on the comma after the weekday.
    const britishDate = new Date(2026, 11, 4).toLocaleDateString("en-GB", { dateStyle: "full" });
    const elements = await openCalendar(root);

    await userEvent.click(dayButton(elements.host, britishDate));

    expect(elements.text.value).toBe("04/12/2026");
    expect(spy).toHaveReceivedEventTimes(1);
    expect(spy.lastEvent?.detail).toEqual({ value: "2026-12-04", formattedValue: "04/12/2026" });
    await expect.poll(() => isOpen(elements)).toBe(false);
    expectFocusedDeep(elements.trigger);
  });

  it.each([
    ["{ArrowRight}", "Sunday, March 1, 2026"],
    ["{ArrowDown}", "Saturday, March 7, 2026"],
    ["{Home}", "Sunday, February 22, 2026"],
    ["{PageUp}", "Wednesday, January 28, 2026"],
    ["{Shift>}{PageDown}{/Shift}", "Sunday, February 28, 2027"],
  ])("moves with %s", async (keys, label) => {
    const { root } = await render(<qui-date-picker dateLocale="en-US" value="2026-02-28" />);
    const { host } = await openCalendar(root);

    await userEvent.keyboard(keys);

    await expect.poll(() => focusedLabel(host)).toBe(label);
  });

  it("mirrors the arrow keys in right-to-left pages", async () => {
    const { root } = await render(
      <div dir="rtl">
        <qui-date-picker dateLocale="en-US" value="2026-02-10" />
      </div>,
    );
    const { host } = await openCalendar(root);

    await userEvent.keyboard("{ArrowLeft}");

    await expect.poll(() => focusedLabel(host)).toBe("Wednesday, February 11, 2026");
  });

  it("jumps to a month from the title", async () => {
    const { root, waitForChanges } = await render(
      <qui-date-picker dateLocale="en-US" value="2026-01-31" />,
    );
    const { host } = await openCalendar(root);

    await userEvent.click(queryPartIn(host, "view-trigger"));
    await waitForChanges();
    await userEvent.click(queryPartIn(host, "next-trigger"));
    await waitForChanges();
    await userEvent.click(queryControl(host, '[part="month"][aria-label="June 2027"]'));

    // June has no 31st.
    await expect.poll(() => focusedLabel(host)).toBe("Wednesday, June 30, 2027");
  });

  it("stays within the range", async () => {
    const { root } = await render(
      <qui-date-picker dateLocale="en-US" value="2026-03-10" min="2026-03-05" max="2026-03-20" />,
    );
    const { host } = await openCalendar(root);
    expect(dayButton(host, "Wednesday, March 4, 2026").disabled).toBe(true);
    expect(dayButton(host, "Thursday, March 5, 2026").disabled).toBe(false);
    expect(queryPartIn(host, "previous-trigger").getAttribute("aria-disabled")).toBe("true");
    expect(queryPartIn(host, "next-trigger").getAttribute("aria-disabled")).toBe("true");

    // A page button at the end of the range changes nothing.
    queryPartIn(host, "next-trigger").click();
    expect(focusedLabel(host)).toBe("Tuesday, March 10, 2026");

    await userEvent.keyboard("{PageDown}");

    await expect.poll(() => focusedLabel(host)).toBe("Friday, March 20, 2026");
  });

  it("shows days of the neighboring months as disabled", async () => {
    const { root } = await render(<qui-date-picker dateLocale="en-US" value="2026-12-31" />);
    const { host } = await openCalendar(root);
    expect(dayButton(host, "Monday, November 30, 2026").disabled).toBe(true);
    expect(dayButton(host, "Friday, January 1, 2027").disabled).toBe(true);

    await userEvent.click(queryPartIn(host, "next-trigger"));

    // The selected day is only marked in its own month.
    const label = "Thursday, December 31, 2026";
    await expect.poll(() => dayButton(host, label).disabled).toBe(true);
    expect(dayButton(host, label).hasAttribute("data-selected")).toBe(false);
  });

  it("starts the week on the chosen day without changing the date format", async () => {
    const { root, setProps } = await render(
      <qui-date-picker dateLocale="en-US" value="2026-12-16" />,
    );
    const { host, text } = await openCalendar(root);
    const firstHeading = (): string | null =>
      queryControl(host, '[role="columnheader"]').getAttribute("aria-label");
    expect(firstHeading()).toBe("Sunday");

    await setProps({ firstDayOfWeek: 1 });

    expect(firstHeading()).toBe("Monday");
    expect(text.value).toBe("12/16/2026");
    await userEvent.keyboard("{Home}");
    await expect.poll(() => focusedLabel(host)).toBe("Monday, December 14, 2026");
  });

  it("picks today", async () => {
    const { root } = await render(<qui-date-picker dateLocale="en-CA" />);
    const { host, text } = await openCalendar(root);

    await userEvent.click(queryPartIn(host, "today-trigger"));

    const now = new Date();
    const local = [now.getFullYear(), now.getMonth() + 1, now.getDate()];
    expect(text.value).toBe(local.map((part) => String(part).padStart(2, "0")).join("-"));
  });

  it("closes on an outside press and when Tab leaves", async () => {
    const { root } = await render(
      <div>
        <qui-date-picker />
        <button type="button">After</button>
      </div>,
    );
    const elements = await openCalendar(root);
    pointerDown(document.body);
    await expect.poll(() => isOpen(elements)).toBe(false);

    await openCalendar(root);
    queryHost<HTMLButtonElement>(root, "button").focus();
    await expect.poll(() => isOpen(elements)).toBe(false);
  });

  it("closes only the calendar with Escape inside a dialog", async () => {
    const { root, spyOnEvent } = await render(
      <qui-dialog defaultOpen>
        <qui-dialog-content>
          <qui-dialog-title>Trip</qui-dialog-title>
          <qui-date-picker />
        </qui-dialog-content>
      </qui-dialog>,
    );
    const spy = spyOnEvent("openchange");
    const elements = await openCalendar(root);

    await userEvent.keyboard("{Escape}");

    await expect.poll(() => isOpen(elements)).toBe(false);
    expectFocusedDeep(elements.trigger);
    expect(spy).not.toHaveReceivedEvent();
  });

  it("cannot be opened while disabled or read-only", async () => {
    const { root, setProps } = await render(<qui-date-picker disabled />);
    const { trigger } = parts(root);
    expect(trigger.disabled).toBe(true);

    await setProps({ disabled: false, readOnly: true });
    expect(trigger.disabled).toBe(true);
  });
});

describe("qui-date-picker validity", () => {
  it("checks the range with the browser's own rules", async () => {
    const { root, setProps } = await render(
      <qui-date-picker value="2026-06-01" min="2026-01-01" max="2026-12-31" />,
    );
    const { host } = parts(root);
    expect(host.matches(":valid")).toBe(true);

    await setProps({ value: "2025-12-31" });
    expect(host.matches(":invalid")).toBe(true);

    await setProps({ min: "2025-01-01" });
    expect(host.matches(":valid")).toBe(true);
  });

  it("reports impossible dates after editing, instead of changing them", async () => {
    const { root } = await render(<qui-date-picker dateLocale="en-GB" />);
    const { host, text } = parts(root);

    await userEvent.type(text, "31022026");
    expect(text.value).toBe("31/02/2026");
    expect(host.matches(":valid")).toBe(true);

    text.blur();
    expect(host.matches(":invalid")).toBe(true);
  });

  it("requires a date only when asked", async () => {
    const { root, setProps } = await render(<qui-date-picker />);
    const { host } = parts(root);
    expect(host.matches(":valid")).toBe(true);

    await setProps({ required: true });
    expect(host.matches(":invalid")).toBe(true);
  });
});

describe("qui-date-picker names", () => {
  it("names the button and the calendar after the field", async () => {
    const { root, waitForChanges } = await render(
      <qui-field>
        <qui-field-label>Event date</qui-field-label>
        <qui-date-picker />
      </qui-field>,
    );
    const host = queryHost(root, "qui-date-picker");
    const trigger = queryPartIn(host, "picker-trigger");
    trigger.click();
    await waitForChanges();

    const label = queryHost(root, "qui-field-label");
    expect(trigger.ariaLabelledByElements).toEqual([label]);
    expect(queryPartIn(host, "calendar").ariaLabelledByElements).toEqual([label]);
  });

  it("uses the browser's word for a day without a field", async () => {
    const { root } = await render(<qui-date-picker dateLocale="vi" />);

    expect(queryPartIn(root, "picker-trigger")).toHaveAttribute("aria-label", "Ngày");
  });
});
