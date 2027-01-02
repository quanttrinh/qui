import type { EventEmitter, VNode } from "@stencil/core";

import type { OptionItem, OptionRow } from "../../../helpers/option/option";
import type { FormControlHost } from "../../form-controller";
import type { PopoverDismissEvent } from "../../popover-controller";

import { quiOptionSource } from "../../../../qui-option/option-source";
import { createFieldControl } from "../../../helpers/field/control";
import { sameRows } from "../../../helpers/option/option";
import {
  type ListMessage,
  optionSlot,
  PANEL_MAX_HEIGHT,
  renderOptionList,
} from "../../../helpers/option/option-list";
import { valueList } from "../../../helpers/value-list";
import { FormController } from "../../form-controller";
import { ListWindowController } from "../../list-window-controller";
import { PopoverController } from "../../popover-controller";
import { OptionListNavigationController } from "../option-list-navigation-controller";
import { OptionSelectionController } from "../option-selection-controller";
import { OptionSourceController } from "../option-source-controller";

/** The props and events the controller reads from its component. */
export interface OptionListHost extends FormControlHost {
  readonly items?: OptionItem[];
  readonly value?: string | string[];
  readonly defaultValue?: string | string[];
  readonly multiple: boolean;
  readonly deselectable?: boolean;
  readonly open?: boolean;
  readonly defaultOpen: boolean;
  readonly valueChange: EventEmitter<{ value: string[]; items: OptionItem[] }>;
  readonly optionRows: EventEmitter<OptionRow[]>;
  readonly openChange: EventEmitter<{ open: boolean; reason: string }>;
}

interface OptionListControllerOptions {
  /** Whether arrow keys wrap around at the ends. */
  loop?: boolean;
  /** The element that owns focus, the field label, and validation. */
  getControl: () => HTMLElement | undefined;
  /** Narrows the options, e.g. to those matching a query. Defaults to all. */
  filter?: (items: readonly OptionItem[]) => readonly OptionItem[];
  onSelect: (value: string) => void;
  /** Called when `qui-option` children change. */
  onInvalidate?: () => void;
  /** Called after a form reset or restore replaced the selection. */
  onSelectionReplaced?: () => void;
  /** Called when the `open` prop, not the user, closed the list. */
  onClosedByProp?: () => void;
  /** Called when the popover dismisses on Escape or outside click. Defaults to closing the menu. */
  onDismiss?: (event: PopoverDismissEvent) => void;
}

interface OptionListRenderProps {
  loading?: boolean;
}

/** Wires form state, options, selection, virtualization, and navigation for select and combobox. */
export class OptionListController {
  private readonly host: OptionListHost;
  private readonly options: OptionListControllerOptions;
  readonly form: FormController;
  readonly source: OptionSourceController;
  readonly selection: OptionSelectionController<OptionItem>;
  readonly window: ListWindowController;
  readonly navigation: OptionListNavigationController<OptionItem>;
  readonly popover: PopoverController;

  private popoverEl?: HTMLDivElement;
  private rows: OptionRow[] = [];
  private announcedRows: OptionRow[] = [];

  constructor(host: OptionListHost, options: OptionListControllerOptions) {
    this.host = host;
    this.options = options;
    this.form = new FormController(host, {
      control: createFieldControl(options.getControl),
      state: () => ({
        multiple: host.multiple,
        values: this.selection.selected,
        validationElement: options.getControl(),
      }),
      onReset: () => {
        this.selection.reset();
        this.navigation.closeMenu("reset");
        options.onSelectionReplaced?.();
      },
      onRestore: (values) => {
        // Selection state owns a mutable array.
        this.selection.restore([...values]);
        options.onSelectionReplaced?.();
      },
    });
    this.source = new OptionSourceController(host, {
      adapter: quiOptionSource,
      // Stencil 5.0.0-rc.27 also sets property-only props from attributes, as strings.
      getItems: () => (Array.isArray(host.items) ? host.items : undefined),
      onInvalidate: options.onInvalidate,
    });
    this.selection = new OptionSelectionController(host, {
      getValue: () => valueList(host.value),
      getDefaultValue: () => valueList(host.defaultValue),
      getItems: () => this.source.items,
      getMultiple: () => host.multiple,
      getDeselectable: () => host.deselectable === true,
      isReadOnly: () => this.form.isReadOnly,
      onChange: (details) => {
        host.valueChange.emit(details);
        this.form.sync();
      },
    });
    this.window = new ListWindowController(host, {
      fallbackViewportSize: PANEL_MAX_HEIGHT,
    });
    this.navigation = new OptionListNavigationController(host, {
      getItems: () => this.visibleItems,
      getSelected: () => this.selection.selected,
      getOpen: () => host.open,
      getDefaultOpen: () => host.defaultOpen,
      isDisabled: () => this.form.isDisabled,
      isReadOnly: () => this.form.isReadOnly,
      isLooping: () => options.loop === true,
      onOpenChange: (open, reason) => {
        host.openChange.emit({ open, reason });
        if (!open && reason === "prop") {
          options.onClosedByProp?.();
        }
      },
      onHide: () => {
        this.window.scrollToStart();
      },
      onReveal: (index) => {
        this.window.revealIndex(index);
      },
    });
    this.popover = new PopoverController(host, {
      isOpen: () => this.navigation.open,
      getPanel: () => this.popoverEl,
      onDismiss: (event) => {
        if (options.onDismiss !== undefined) {
          options.onDismiss(event);
        } else {
          this.navigation.closeMenu(event.reason);
        }
      },
    });
  }

  get control(): HTMLElement | undefined {
    return this.options.getControl();
  }

  get visibleItems(): readonly OptionItem[] {
    return this.options.filter?.(this.source.items) ?? this.source.items;
  }

  /** Whether the user sees a list: options, or the app's own content for an empty one. */
  isShown(loading = false): boolean {
    const message = this.message(loading);
    const slots = Array.from(this.host.hostElement.children, (child) => child.getAttribute("slot"));
    return (
      this.navigation.open && (this.visibleItems.length > 0 || slots.includes(message ?? null))
    );
  }

  private message(loading: boolean): ListMessage | undefined {
    if (loading) {
      return "loading";
    }
    return this.visibleItems.length === 0 ? "empty" : undefined;
  }

  /** Renders the popover and its visible rows. A closed list has no rows. */
  render({ loading = false }: OptionListRenderProps = {}): VNode {
    const { open } = this.navigation;
    const { visibleItems } = this;
    const { selected } = this.selection;
    const list = open
      ? this.window.getList(visibleItems)
      : { total: visibleItems.length, entries: [], offset: 0, totalSize: 0 };
    this.rows = list.entries.map(({ item }) => ({
      slot: optionSlot(item),
      item,
      selected: selected.includes(item.value),
    }));
    return renderOptionList({
      list,
      open,
      multiple: this.host.multiple,
      message: this.message(loading),
      hidden: !this.isShown(loading),
      activeValue: this.navigation.activeValue,
      selected,
      popoverRef: this.setPopover,
      viewportRef: this.setViewport,
      onScroll: this.handleScroll,
      onRowClick: this.handleRowClick,
      onRowPointerMove: this.handleRowPointerMove,
    });
  }

  /** Reports the rendered rows, unless the app already has the same ones. */
  announceRows(): void {
    const { rows } = this;
    if (!sameRows(rows, this.announcedRows)) {
      this.announcedRows = rows;
      this.host.optionRows.emit(rows);
    }
  }

  private readonly setPopover = (element?: HTMLDivElement): void => {
    this.popoverEl = element;
  };

  private readonly setViewport = (element?: HTMLElement): void => {
    this.window.setViewport(element);
  };

  private readonly handleScroll = (): void => {
    this.window.handleScroll();
  };

  private readonly handleRowClick = ({ currentTarget }: MouseEvent): void => {
    if (currentTarget instanceof HTMLElement && currentTarget.dataset.value !== undefined) {
      this.options.onSelect(currentTarget.dataset.value);
    }
  };

  private readonly handleRowPointerMove = ({ currentTarget }: PointerEvent): void => {
    if (currentTarget instanceof HTMLElement && currentTarget.dataset.disabled === undefined) {
      this.navigation.setActive(currentTarget.dataset.value);
    }
  };
}
