import { describe, expect, h, it, render } from "@stencil/vitest";
import { userEvent } from "vitest/browser";

import { queryPartIn, resolveHost } from "../../../tests/test-utils/component";
import { waitForShadowStyles } from "../../../tests/test-utils/dom-ready";

const measure = async (
  host: HTMLElement,
): Promise<{ height: number; width: number; color: string }> => {
  await waitForShadowStyles(host);
  const button = queryPartIn<HTMLButtonElement>(host, "button");
  const { height, width } = button.getBoundingClientRect();
  return { height, width, color: getComputedStyle(button).backgroundColor };
};

describe("qui-button", () => {
  it("applies variant, size, and icon-only styles", async () => {
    const { root: plainHost } = await render(<qui-button>Save</qui-button>);
    const plain = await measure(plainHost);
    const { root } = await render(
      <qui-button variant="tonal" size="sm" iconOnly>
        +
      </qui-button>,
    );
    const small = await measure(root);

    expect(queryPartIn<HTMLButtonElement>(root, "button").type).toBe("button");
    expect(small.color).not.toBe(plain.color);
    expect(small.height).toBeLessThan(plain.height);
    expect(small.width).toBe(small.height);
  });

  it("renders an anchor when href is provided and removes it when disabled", async () => {
    const { root, setProps, waitForChanges } = await render(
      <qui-button href="/target" target="_blank" rel="noreferrer">
        Link
      </qui-button>,
    );
    const anchor = queryPartIn<HTMLAnchorElement>(root, "button");

    expect(anchor.getAttribute("href")).toBe("/target");
    expect(anchor.target).toBe("_blank");
    expect(anchor.rel).toBe("noreferrer");

    await setProps({ disabled: true });
    await waitForChanges();
    expect(anchor.hasAttribute("href")).toBe(false);
    expect(anchor).toHaveAttribute("aria-disabled", "true");
    expect(anchor.tabIndex).toBe(-1);

    await setProps({ disabled: false });
    await waitForChanges();
    expect(anchor.getAttribute("href")).toBe("/target");
  });

  it("labels an icon-only button through the internal control", async () => {
    const { root } = await render(
      <qui-button iconOnly accessibleLabel="Add">
        +
      </qui-button>,
    );
    const button = queryPartIn<HTMLButtonElement>(root, "button");

    expect(button).toHaveAttribute("aria-label", "Add");
  });

  it("sizes, colors and centers a plain svg like its text", async () => {
    const { root } = await render(
      <qui-button iconOnly accessibleLabel="Add">
        <svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true">
          <path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5z" />
        </svg>
      </qui-button>,
    );
    await waitForShadowStyles(root);
    const button = queryPartIn<HTMLButtonElement>(root, "button");
    const svg = root.querySelector("svg");
    if (svg === null) {
      throw new Error("Expected an svg.");
    }
    const icon = svg.getBoundingClientRect();
    const box = button.getBoundingClientRect();
    const { color, fontSize } = getComputedStyle(button);

    expect(icon.width).toBeCloseTo(Number.parseFloat(fontSize), 1);
    expect(icon.height).toBeCloseTo(icon.width, 1);
    expect(icon.x + icon.width / 2).toBeCloseTo(box.x + box.width / 2, 0);
    expect(icon.y + icon.height / 2).toBeCloseTo(box.y + box.height / 2, 0);
    expect(getComputedStyle(svg).fill).toBe(color);
  });

  it("disables the native button", async () => {
    const { root } = await render(<qui-button disabled>Save</qui-button>);
    const button = queryPartIn<HTMLButtonElement>(root, "button");
    expect(button.disabled).toBe(true);
  });
});

describe("qui-button form integration", () => {
  it("submits the surrounding form", async () => {
    let submissions = 0;
    const { root, waitForChanges } = await render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submissions += 1;
        }}
      >
        <qui-button type="submit">Save</qui-button>
      </form>,
    );
    const host = resolveHost<HTMLQuiButtonElement>(root, "qui-button");
    const button = queryPartIn<HTMLButtonElement>(host, "button");

    button.click();
    await waitForChanges();

    expect(submissions).toBe(1);
  });

  it("does not submit when disabled", async () => {
    let submissions = 0;
    const { root, waitForChanges } = await render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submissions += 1;
        }}
      >
        <qui-button type="submit" disabled>
          Save
        </qui-button>
      </form>,
    );
    const host = resolveHost<HTMLQuiButtonElement>(root, "qui-button");
    const button = queryPartIn<HTMLButtonElement>(host, "button");

    button.click();
    await waitForChanges();

    expect(submissions).toBe(0);
  });

  it("lets a click handler cancel reset", async () => {
    let resets = 0;
    const { root, waitForChanges } = await render(
      <form
        onReset={() => {
          resets += 1;
        }}
      >
        <qui-button
          type="reset"
          onClick={(event) => {
            event.preventDefault();
          }}
        >
          Reset
        </qui-button>
      </form>,
    );
    const host = resolveHost<HTMLQuiButtonElement>(root, "qui-button");
    const button = queryPartIn<HTMLButtonElement>(host, "button");

    button.click();
    await waitForChanges();

    expect(resets).toBe(0);
  });

  it("lets a click handler cancel submission", async () => {
    let submissions = 0;
    const { root, waitForChanges } = await render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submissions += 1;
        }}
      >
        <qui-button
          type="submit"
          onClick={(event) => {
            event.preventDefault();
          }}
        >
          Save
        </qui-button>
      </form>,
    );
    const host = resolveHost<HTMLQuiButtonElement>(root, "qui-button");
    const button = queryPartIn<HTMLButtonElement>(host, "button");

    button.click();
    await waitForChanges();

    expect(submissions).toBe(0);
  });

  it("resets the surrounding form", async () => {
    let resets = 0;
    const { root, waitForChanges } = await render(
      <form
        onReset={() => {
          resets += 1;
        }}
      >
        <qui-button type="reset">Reset</qui-button>
      </form>,
    );
    const host = resolveHost<HTMLQuiButtonElement>(root, "qui-button");
    const button = queryPartIn<HTMLButtonElement>(host, "button");

    button.click();
    await waitForChanges();

    expect(resets).toBe(1);
  });
});

describe("qui-button form association", () => {
  it("is a no-op without a form owner", async () => {
    const { root, waitForChanges } = await render(
      <div>
        <qui-button type="submit">Save</qui-button>
      </div>,
    );
    const host = resolveHost<HTMLQuiButtonElement>(root, "qui-button");
    const button = queryPartIn<HTMLButtonElement>(host, "button");

    expect(() => {
      button.click();
    }).not.toThrow();
    await waitForChanges();
  });

  it("uses the form attribute with native precedence", async () => {
    let targetSubmissions = 0;
    let outerSubmissions = 0;
    const { root, waitForChanges } = await render(
      <div>
        <form
          id="target-form"
          onSubmit={(event) => {
            event.preventDefault();
            targetSubmissions += 1;
          }}
        />
        <form
          onSubmit={(event) => {
            event.preventDefault();
            outerSubmissions += 1;
          }}
        >
          <qui-button form="target-form" type="submit">
            Save
          </qui-button>
        </form>
      </div>,
    );
    const host = resolveHost<HTMLQuiButtonElement>(root, "qui-button");
    const button = queryPartIn<HTMLButtonElement>(host, "button");

    button.click();
    await waitForChanges();

    expect(targetSubmissions).toBe(1);
    expect(outerSubmissions).toBe(0);
  });

  it("ignores a form attribute that does not resolve to a form", async () => {
    let submissions = 0;
    const { root, waitForChanges } = await render(
      <div>
        <div id="not-a-form" />
        <form
          onSubmit={(event) => {
            event.preventDefault();
            submissions += 1;
          }}
        >
          <qui-button form="not-a-form" type="submit">
            Save
          </qui-button>
        </form>
      </div>,
    );
    const host = resolveHost<HTMLQuiButtonElement>(root, "qui-button");
    const button = queryPartIn<HTMLButtonElement>(host, "button");

    button.click();
    await waitForChanges();

    expect(submissions).toBe(0);
  });

  it("keeps a type=button inert inside a form", async () => {
    let submissions = 0;
    const { root, waitForChanges } = await render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submissions += 1;
        }}
      >
        <qui-button>Save</qui-button>
      </form>,
    );
    const host = resolveHost<HTMLQuiButtonElement>(root, "qui-button");
    const button = queryPartIn<HTMLButtonElement>(host, "button");

    button.click();
    await waitForChanges();

    expect(submissions).toBe(0);
  });

  it("ignores an empty form attribute", async () => {
    let submissions = 0;
    const { root, waitForChanges } = await render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submissions += 1;
        }}
      >
        <qui-button form="" type="submit">
          Save
        </qui-button>
      </form>,
    );
    const host = resolveHost<HTMLQuiButtonElement>(root, "qui-button");
    const button = queryPartIn<HTMLButtonElement>(host, "button");

    expect(() => {
      button.click();
    }).not.toThrow();
    await waitForChanges();

    expect(submissions).toBe(0);
  });
});

describe("qui-button theming", () => {
  it("overrides container and label colors per host", async () => {
    const { root, waitForChanges } = await render(<qui-button>Save</qui-button>);
    const button = queryPartIn<HTMLButtonElement>(root, "button");
    button.style.setProperty("transition", "none", "important");

    root.style.setProperty("--qui-button-container-color", "rgb(1, 2, 3)");
    root.style.setProperty("--qui-button-label-color", "rgb(4, 5, 6)");
    await waitForChanges();

    const computed = getComputedStyle(button);
    expect(computed.backgroundColor).toBe("rgb(1, 2, 3)");
    expect(computed.color).toBe("rgb(4, 5, 6)");
  });

  it("applies the custom outline color to outlined buttons", async () => {
    const { root } = await render(<qui-button variant="outlined">Save</qui-button>);
    const button = queryPartIn<HTMLButtonElement>(root, "button");

    root.style.setProperty("--qui-button-outline-color", "rgb(7, 8, 9)");

    expect(getComputedStyle(button).borderTopColor).toBe("rgb(7, 8, 9)");
  });

  it("uses the custom state-layer color for the hover overlay", async () => {
    const { root } = await render(<qui-button>Save</qui-button>);
    const button = queryPartIn<HTMLButtonElement>(root, "button");

    root.style.setProperty("--qui-button-state-layer-color", "rgb(10, 11, 12)");

    expect(getComputedStyle(button, "::before").backgroundColor).toBe("rgb(10, 11, 12)");
  });
});

describe("qui-button shape", () => {
  it.each([
    ["sm", 11.2, 16],
    ["md", 14, 20],
    ["lg", 16.8, 24],
  ] as const)("rounds a %s button on hover and more when pressed", async (size, hover, pressed) => {
    const { root } = await render(<qui-button size={size}>Save</qui-button>);
    const button = queryPartIn<HTMLButtonElement>(root, "button");
    button.style.setProperty("transition", "none", "important");
    const radius = (): number => Number.parseFloat(getComputedStyle(button).borderTopLeftRadius);
    // An earlier test file can leave the pointer where the button renders.
    await userEvent.unhover(button);
    await expect.poll(radius).toBe(9);

    await userEvent.hover(button);
    expect(radius()).toBeCloseTo(hover);

    const radiusWhilePressed = new Promise<number>((resolve) => {
      button.addEventListener("mousedown", () => {
        requestAnimationFrame(() => {
          resolve(radius());
        });
      });
    });
    await userEvent.click(button, { delay: 100 });
    expect(await radiusWhilePressed).toBeCloseTo(pressed);
    await userEvent.unhover(button);
  });

  it("keeps its shape and drops its color when disabled", async () => {
    const { root } = await render(
      <qui-button variant="destructive" disabled>
        Delete
      </qui-button>,
    );
    const button = queryPartIn<HTMLButtonElement>(root, "button");
    const reference = document.createElement("div");
    reference.style.backgroundColor = "var(--md-sys-color-error)";
    root.append(reference);

    await expect.poll(() => getComputedStyle(button).borderTopLeftRadius).toBe("9px");
    expect(getComputedStyle(button).backgroundColor).not.toBe(
      getComputedStyle(reference).backgroundColor,
    );
  });

  it("draws a 2px focus ring", async () => {
    const { root } = await render(<qui-button>Save</qui-button>);
    const button = queryPartIn<HTMLButtonElement>(root, "button");

    // Safari skips buttons in the tab order by default; the key press still makes focus visible.
    await userEvent.tab();
    button.focus();
    expect(getComputedStyle(button).outlineWidth).toBe("2px");
    expect(getComputedStyle(button).outlineStyle).toBe("solid");
  });
});
