import { describe, expect, it, vi } from "vitest";

import type { AccordionContext, AccordionItemContext } from "../../qui-accordion/accordion-context";
import type { DialogContext } from "../../qui-dialog/context";
import type { RadioGroupContext } from "../../qui-radio/context";
import type { TabsContext } from "../../qui-tabs/context";
import type { ContextPartOptions } from "../controllers";
import type { FieldApi } from "../helpers/field";

import { createTestControllerHost } from "../../../../tests/test-utils/controller-host";
import { accordionContext, accordionItemContext } from "../../qui-accordion/accordion-context";
import { dialogContext } from "../../qui-dialog/context";
import { radioGroupContext } from "../../qui-radio/context";
import { tabsContext } from "../../qui-tabs/context";
import { ContextPartController, FormController } from "../controllers";
import { fieldContext } from "../helpers/field";
import { KeyedHostRegistry } from "../helpers/keyed-host-registry";
import { RovingFocusRegistry } from "../helpers/roving-focus";
import { clearContext, provideContext } from "./index";

function createFieldApi(): FieldApi {
  return {
    ids: {
      root: "field",
      control: "field-control",
      label: "field-label",
      errorText: "field-error",
      helperText: "field-helper",
    },
    invalid: () => false,
    disabled: () => false,
    readOnly: () => false,
    required: () => false,
    getInputProps: () => ({
      id: "field-control",
      disabled: false,
      required: false,
      "data-scope": "field",
      "data-part": "input",
    }),
    getLabelProps: () => ({
      id: "field-label",
      htmlFor: "field-control",
      "data-scope": "field",
      "data-part": "label",
    }),
    getHelperTextProps: () => ({
      id: "field-helper",
      "data-scope": "field",
      "data-part": "helper-text",
    }),
    getErrorTextProps: () => ({
      id: "field-error",
      "data-scope": "field",
      "data-part": "error-text",
    }),
    getLabelHost: () => undefined,
    getHelperTextHosts: () => [],
    getErrorTextHosts: () => [],
    registerLabel: () => () => undefined,
    registerHelperText: () => () => undefined,
    registerErrorText: () => () => undefined,
    registerControl: () => () => undefined,
    focusControl: () => undefined,
    clickControl: () => undefined,
  };
}

function createTabsContext(): TabsContext {
  return { subscribe: () => () => undefined } as unknown as TabsContext;
}

function createRadioGroupContext(): RadioGroupContext {
  return { subscribe: () => () => undefined } as unknown as RadioGroupContext;
}

function createDialogContext(): DialogContext {
  return { subscribe: () => () => undefined } as unknown as DialogContext;
}

function createAccordionContext(): AccordionContext {
  return {
    isExpanded: () => false,
    isFocused: () => false,
    isDisabled: () => false,
    orientation: () => "vertical",
    textDirection: () => undefined,
    toggle: () => undefined,
    focus: () => undefined,
    blur: () => undefined,
    move: () => undefined,
    edge: () => undefined,
    triggers: new RovingFocusRegistry(),
    contents: new KeyedHostRegistry(),
    rootId: () => "accordion",
    itemId: (value) => `accordion-item-${value}`,
    triggerId: (value) => `accordion-trigger-${value}`,
    contentId: (value) => `accordion-content-${value}`,
  };
}

function createItemContext(accordion: AccordionContext, value: string): AccordionItemContext {
  return {
    ...accordion,
    item: () => ({ value }),
    isItemDisabled: () => accordion.isDisabled(),
  };
}

function createTree(): { provider: HTMLElement; consumer: HTMLElement } {
  const provider = document.createElement("div");
  const consumer = document.createElement("div");
  provider.append(consumer);
  document.body.append(provider);
  return { provider, consumer };
}

function createPart<TContext>(
  hostElement: HTMLElement,
  options: ContextPartOptions<TContext>,
): ContextPartController<TContext> {
  return new ContextPartController(
    {
      hostElement,
      addController: (): void => undefined,
      removeController: (): void => undefined,
      requestUpdate: (): void => undefined,
    },
    options,
  );
}

describe("context provider notifications", () => {
  it("notifies a waiting part when a real field provider registers", async () => {
    const { provider, consumer } = createTree();
    const field = createFieldApi();
    const update = vi.fn((): void => undefined);
    const part = createPart(consumer, {
      context: fieldContext,
      update,
    });

    part.hostWillLoad();
    expect(part.context).toBeUndefined();

    provideContext(provider, fieldContext, field);
    await Promise.resolve();

    expect(part.context).toBe(field);
    expect(update).toHaveBeenCalledOnce();

    part.hostDisconnected();
    clearContext(provider, fieldContext);
    provider.remove();
  });

  it("attaches a FormController after a late field provider", async () => {
    const { provider, consumer } = createTree();
    const field = createFieldApi();
    const onChange = vi.fn((): void => undefined);
    const requestUpdate = vi.fn((): void => undefined);
    const internals = {
      setFormValue: vi.fn(),
      setValidity: vi.fn(),
    } as unknown as ElementInternals;
    const host = Object.assign(createTestControllerHost(consumer), {
      requestUpdate,
      internals,
      disabled: false,
      readOnly: false,
      required: false,
      invalid: false,
    });
    const controller = new FormController(host, {
      state: () => ({ values: [] }),
      onReset: (): void => undefined,
      onRestore: (): void => undefined,
      onChange,
    });

    host.run("hostConnected");
    expect(controller.fieldApi).toBeUndefined();

    provideContext(provider, fieldContext, field);
    await Promise.resolve();

    expect(controller.fieldApi).toBe(field);
    expect(onChange).toHaveBeenCalledOnce();
    expect(requestUpdate).toHaveBeenCalledOnce();

    clearContext(provider, fieldContext);
    await Promise.resolve();

    expect(controller.fieldApi).toBeUndefined();
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(requestUpdate).toHaveBeenCalledTimes(2);

    host.run("hostDisconnected");
    provider.remove();
  });

  it("replaces a field and tears down the previous registration", async () => {
    const { provider, consumer } = createTree();
    const first = createFieldApi();
    const second = createFieldApi();
    const teardown = vi.fn();
    const setup = vi.fn(() => teardown);
    const part = createPart(consumer, {
      context: fieldContext,
      setup,
    });

    part.hostWillLoad();
    provideContext(provider, fieldContext, first);
    await Promise.resolve();
    expect(part.context).toBe(first);

    provideContext(provider, fieldContext, second);
    await Promise.resolve();

    expect(part.context).toBe(second);
    expect(teardown).toHaveBeenCalledOnce();
    expect(setup).toHaveBeenLastCalledWith(second);

    part.hostDisconnected();
    clearContext(provider, fieldContext);
    provider.remove();
  });
});

describe("late providers for other context families", () => {
  it("attaches a tabs part after its provider", async () => {
    const { provider, consumer } = createTree();
    const tabs = createTabsContext();
    const part = createPart(consumer, {
      context: tabsContext,
    });

    part.hostWillLoad();
    provideContext(provider, tabsContext, tabs);
    await Promise.resolve();

    expect(part.context).toBe(tabs);

    part.hostDisconnected();
    clearContext(provider, tabsContext);
    provider.remove();
  });

  it("attaches a radio part after its group", async () => {
    const { provider, consumer } = createTree();
    const group = createRadioGroupContext();
    const part = createPart(consumer, {
      context: radioGroupContext,
    });

    part.hostWillLoad();
    provideContext(provider, radioGroupContext, group);
    await Promise.resolve();

    expect(part.context).toBe(group);

    part.hostDisconnected();
    clearContext(provider, radioGroupContext);
    provider.remove();
  });

  it("attaches a dialog part after its provider", async () => {
    const { provider, consumer } = createTree();
    const dialog = createDialogContext();
    const part = createPart(consumer, {
      context: dialogContext,
    });

    part.hostWillLoad();
    provideContext(provider, dialogContext, dialog);
    await Promise.resolve();

    expect(part.context).toBe(dialog);

    part.hostDisconnected();
    clearContext(provider, dialogContext);
    provider.remove();
  });
});

function createAccordionTree(values: string[]): {
  host: HTMLElement;
  itemParts: ContextPartController<AccordionContext>[];
  contentParts: ContextPartController<AccordionItemContext>[];
} {
  const host = document.createElement("div");
  document.body.append(host);
  const itemParts: ContextPartController<AccordionContext>[] = [];
  const contentParts: ContextPartController<AccordionItemContext>[] = [];

  for (const value of values) {
    const itemHost = document.createElement("div");
    const contentHost = document.createElement("div");
    itemHost.append(contentHost);
    host.append(itemHost);

    const itemPart = createPart(itemHost, {
      context: accordionContext,
      setup: (accordion: AccordionContext) => {
        provideContext(itemHost, accordionItemContext, createItemContext(accordion, value));
        return () => {
          clearContext(itemHost, accordionItemContext);
        };
      },
    });
    const contentPart = createPart(contentHost, {
      context: accordionItemContext,
    });

    itemPart.hostWillLoad();
    contentPart.hostWillLoad();
    itemParts.push(itemPart);
    contentParts.push(contentPart);
  }

  return { host, itemParts, contentParts };
}

function destroyAccordionTree(tree: ReturnType<typeof createAccordionTree>): void {
  for (const part of [...tree.itemParts, ...tree.contentParts]) {
    part.hostDisconnected();
  }
  clearContext(tree.host, accordionContext);
  tree.host.remove();
}

describe("accordion cascading notifications", () => {
  it("attaches every item and consumer when the accordion provider appears", async () => {
    const tree = createAccordionTree(["one", "two", "three"]);
    expect(tree.itemParts.every((part) => part.context === undefined)).toBe(true);
    expect(tree.contentParts.every((part) => part.context === undefined)).toBe(true);

    const accordion = createAccordionContext();
    provideContext(tree.host, accordionContext, accordion);
    await Promise.resolve();

    expect(tree.itemParts.every((part) => part.context === accordion)).toBe(true);
    expect(tree.contentParts.every((part) => part.context !== undefined)).toBe(true);
    destroyAccordionTree(tree);
  });
});
