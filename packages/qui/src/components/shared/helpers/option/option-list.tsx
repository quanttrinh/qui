import type { VNode } from "@stencil/core";

import { h } from "@stencil/core";

import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import type { PopoverDismissEvent } from "../../../qui-popover/qui-popover";
import type { ListEntry, ListWindow } from "../list-window/model";
import type { OptionItem } from "./option";

import { clientStyle } from "../dom/client-style";
import { CheckIcon } from "../icons";

/** Listbox id. It is unique enough: ids are scoped to each shadow root. */
export const LIST_ID = "listbox";

/** The id of the row at `index`, for `aria-activedescendant`. */
export function optionId(index: number): string | undefined {
  return index === -1 ? undefined : `${LIST_ID}-${index}`;
}

/** The pixels of the popover's `md` maximum height. */
export const PANEL_MAX_HEIGHT = 320;

const listStyles = {
  listbox: css({
    "&[hidden]": { display: "none" },
    display: "flex",
    flexDir: "column",
    boxSizing: "border-box",
    minH: "0",
    overflow: "hidden",
    w: "full",
    p: "1",
    bgColor: `var(--qui-option-list-container-color, ${token("colors.surfaceContainer")})`,
    borderWidth: "1px",
    borderColor: `var(--qui-option-list-border-color, ${token("colors.outlineVariant")})`,
    rounded: "floating",
    shadow: "floating",
  }),
  viewport: css({
    flex: "1 1 auto",
    minH: "0",
    overflowY: "auto",
  }),
  canvas: css({ pos: "relative" }),
  block: css({ pos: "absolute", insetX: "0", insetBlockStart: "0" }),
  empty: css({
    display: "block",
    px: "3",
    py: "2",
    fontSize: "sm",
    color: `var(--qui-option-list-empty-color, ${token("colors.onSurfaceVariant")})`,
  }),
  srOnly: css({
    pos: "absolute",
    w: "1px",
    h: "1px",
    p: "0",
    overflow: "hidden",
    clip: "rect(0, 0, 0, 0)",
    whiteSpace: "nowrap",
    borderWidth: "0",
  }),
  item: css({
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "2",
    w: "full",
    // A 36px pill in a 38px row. Rows are measured, so the gap has to be inside them.
    minH: "38px",
    borderBlockWidth: "1px",
    borderColor: "transparent",
    backgroundClip: "padding-box",
    rounded: "control",
    px: "3",
    fontSize: "sm",
    color: `var(--qui-option-list-option-color, ${token("colors.onSurface")})`,
    cursor: "pointer",
    "&[data-highlighted]": {
      bgColor: `var(--qui-option-list-option-hover-color, ${token("colors.surfaceContainerHighest")})`,
      // Forced colors replace every background, and show this instead.
      outlineStyle: "solid",
      ringWidth: "2px",
      ringColor: "transparent",
      ringOffset: "-3px",
    },
    "&[data-state=checked]": {
      bgColor: `var(--qui-option-list-option-selected-color, ${token("colors.primary")})`,
      color: `var(--qui-option-list-option-selected-text-color, ${token("colors.onPrimary")})`,
      fontWeight: "medium",
      rounded: "plate",
    },
    // The same fill, one shade lighter or darker, so a selected option also shows it is active.
    "&[data-state=checked][data-highlighted]": {
      bgColor:
        "color-mix(in srgb, var(--qui-option-list-option-selected-color, {colors.primary}), currentColor 16%)",
    },
    "&[data-disabled]": { opacity: 0.45, cursor: "not-allowed" },
  }),
  itemText: css({
    flex: "1",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  }),
  itemIndicator: css({
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    w: "5",
    color: `var(--qui-option-list-indicator-color, currentColor)`,
    fontSize: "sm",
  }),
};

/** The slot that says why a list has no options. */
export type ListMessage = "empty" | "loading";

interface OptionListProps<TItem extends OptionItem> {
  list: ListWindow<TItem>;
  open: boolean;
  multiple: boolean;
  /** The slot shown instead of options. */
  message?: ListMessage;
  /** Hides a list with neither options nor a message. */
  hidden: boolean;
  activeValue?: string;
  selected: readonly string[];
  viewportRef: (element?: HTMLDivElement) => void;
  onDismiss: (event: CustomEvent<PopoverDismissEvent>) => void;
  onScroll: (event: Event) => void;
  // One stable listener serves every row and reads the row's data from `currentTarget`.
  onRowClick: (event: MouseEvent) => void;
  onRowPointerMove: (event: PointerEvent) => void;
}

interface OptionRowProps<TItem extends OptionItem> extends Pick<
  OptionListProps<TItem>,
  "activeValue" | "onRowClick" | "onRowPointerMove"
> {
  entry: ListEntry<TItem>;
  total: number;
  selected: boolean;
}

/** Pressing a row leaves focus on the control. */
function keepFocus(event: MouseEvent): void {
  event.preventDefault();
}

/** The slot that replaces an option's label. */
export function optionSlot({ value }: OptionItem): string {
  return `option:${value}`;
}

/** Shared popover + listbox markup used by select and combobox. */
export function renderOptionList<TItem extends OptionItem>({
  list,
  open,
  multiple,
  message,
  hidden,
  activeValue,
  selected,
  viewportRef,
  onDismiss,
  onScroll,
  onRowClick,
  onRowPointerMove,
}: OptionListProps<TItem>): VNode {
  const selectedValues = new Set(selected);
  return (
    <qui-popover
      open={open}
      sameWidth
      placement="bottom-start"
      maxHeight="md"
      bare
      onDismiss={onDismiss}
    >
      <div
        id={LIST_ID}
        role="listbox"
        hidden={hidden}
        class={listStyles.listbox}
        part="listbox"
        aria-multiselectable={multiple ? "true" : undefined}
      >
        <div ref={viewportRef} class={listStyles.viewport} part="viewport" onScroll={onScroll}>
          <div class={listStyles.canvas} style={clientStyle({ height: `${list.totalSize}px` })}>
            <div
              class={listStyles.block}
              style={clientStyle({ transform: `translateY(${list.offset}px)` })}
            >
              {list.entries.map((entry) =>
                renderOptionRow({
                  entry,
                  total: list.total,
                  activeValue,
                  selected: selectedValues.has(entry.item.value),
                  onRowClick,
                  onRowPointerMove,
                }),
              )}
            </div>
          </div>
          <output
            class={message === undefined || list.total > 0 ? listStyles.srOnly : listStyles.empty}
            part={message}
            aria-live="polite"
          >
            {message !== undefined && <slot name={message} />}
          </output>
        </div>
      </div>
    </qui-popover>
  );
}

function renderOptionRow<TItem extends OptionItem>({
  entry,
  total,
  activeValue,
  selected,
  onRowClick,
  onRowPointerMove,
}: OptionRowProps<TItem>): VNode {
  const { item } = entry;
  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/interactive-supports-focus -- The control keeps focus and handles keys through `aria-activedescendant`.
    <div
      key={entry.index}
      id={optionId(entry.index)}
      role="option"
      class={listStyles.item}
      part="option"
      data-index={entry.index}
      data-value={item.value}
      data-highlighted={item.value === activeValue ? "" : undefined}
      data-state={selected ? "checked" : "unchecked"}
      data-disabled={item.disabled ? "" : undefined}
      aria-selected={selected ? "true" : "false"}
      aria-disabled={item.disabled ? "true" : undefined}
      aria-posinset={entry.index + 1}
      aria-setsize={total}
      onMouseDown={keepFocus}
      onPointerMove={onRowPointerMove}
      onClick={onRowClick}
    >
      <span class={listStyles.itemText} part="option-text">
        <slot name={optionSlot(item)}>{item.label}</slot>
      </span>
      <span class={listStyles.itemIndicator} part="option-indicator" hidden={!selected}>
        <CheckIcon />
      </span>
    </div>
  );
}
