import { describe, expect, it, vi } from "vitest";

import type { AccordionItemContext } from "../../qui-accordion/accordion-context";
import type { ContextPartOptions } from "../controllers";
import type { FieldApi } from "../helpers/field";

import { createTestControllerHost } from "../../../../tests/test-utils/controller-host";
import { accordionContext, accordionItemContext } from "../../qui-accordion/accordion-context";
import { AccordionController } from "../../qui-accordion/controller";
import { ContextPartController, FormController } from "../controllers";
import { createFieldApi, fieldContext } from "../helpers/field";
import { clearContext, provideContext } from "./index";

function createField(): FieldApi {
  const state = { disabled: false, readOnly: false, required: false, invalid: false };
  return createFieldApi(state, () => undefined);
}

function createItemContext(accordion: AccordionController, value: string): AccordionItemContext {
  return {
    accordion,
    value: () => value,
    isExpanded: () => false,
    isDisabled: () => false,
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
    const field = createField();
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
    const field = createField();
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
    const first = createField();
    const second = createField();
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

function createAccordionTree(values: string[]): {
  host: HTMLElement;
  itemParts: ContextPartController<AccordionController>[];
  contentParts: ContextPartController<AccordionItemContext>[];
} {
  const host = document.createElement("div");
  document.body.append(host);
  const itemParts: ContextPartController<AccordionController>[] = [];
  const contentParts: ContextPartController<AccordionItemContext>[] = [];

  for (const value of values) {
    const itemHost = document.createElement("div");
    const contentHost = document.createElement("div");
    itemHost.append(contentHost);
    host.append(itemHost);

    const itemPart = createPart(itemHost, {
      context: accordionContext,
      setup: (accordion: AccordionController) => {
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

    const accordion = new AccordionController(
      Object.assign(createTestControllerHost(), {
        multiple: false,
        collapsible: false,
        disabled: false,
        orientation: "vertical" as const,
      }),
      () => undefined,
    );
    provideContext(tree.host, accordionContext, accordion);
    await Promise.resolve();

    expect(tree.itemParts.every((part) => part.context === accordion)).toBe(true);
    expect(tree.contentParts.every((part) => part.context !== undefined)).toBe(true);
    destroyAccordionTree(tree);
  });
});
