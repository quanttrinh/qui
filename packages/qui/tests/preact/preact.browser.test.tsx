import { h, render } from "preact";
import { afterEach, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";

const container = document.createElement("div");
document.body.append(container);

afterEach(() => {
  render(null, container);
});

it("types and handles a component's props, ref and lowercase events", async () => {
  const typed = vi.fn<(value: string) => void>();
  let element: HTMLQuiInputElement | null = null;
  render(
    <qui-input
      ref={(input) => {
        element = input;
      }}
      class="wide"
      inputModeHint="email"
      onvaluechange={(event) => {
        typed(event.detail.value);
      }}
    />,
    container,
  );
  await customElements.whenDefined("qui-input");
  const input = container.querySelector("qui-input");
  await input?.componentOnReady();
  await input?.focusControl();
  await userEvent.keyboard("a");

  expect(element).toBe(input);
  expect(typed).toHaveBeenCalledExactlyOnceWith("a");
});

it("styles newly mounted components synchronously across client-side route swaps", async () => {
  render(<qui-button>Route A</qui-button>, container);
  await customElements.whenDefined("qui-button");
  await container.querySelector("qui-button")?.componentOnReady();

  render(
    <main>
      <qui-button>Route B</qui-button>
    </main>,
    container,
  );
  const next = container.querySelector("qui-button");
  await next?.componentOnReady();
  const internal = next?.shadowRoot?.querySelector("button");

  expect(next?.shadowRoot?.adoptedStyleSheets.length).toBeGreaterThan(0);
  expect(internal).not.toBeNull();
  expect(getComputedStyle(internal as HTMLElement).height).toBe("40px");
});

it("rejects props and events that do not exist", () => {
  const elements = [
    <qui-radio value="a" />,
    // @ts-expect-error -- `value` is required.
    <qui-radio />,
    // @ts-expect-error -- Preact 10 would listen for `Valuechange`.
    <qui-input onValuechange={() => undefined} />,
    // @ts-expect-error -- Not a variant.
    <qui-button variant="loud" />,
  ];

  expect(elements).toHaveLength(4);
});
