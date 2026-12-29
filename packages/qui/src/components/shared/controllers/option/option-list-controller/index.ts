import type { EventEmitter, VNode } from "@stencil/core";

import type { PopoverDismissEvent } from "../../../../qui-popover/qui-popover";
import type { OptionItem, OptionRender } from "../../../helpers/option/option";
import type { FormControlHost } from "../../form-controller";

import { quiOptionSource } from "../../../../qui-option/option-source";
import { createFieldControl } from "../../../helpers/field/control";
import { PANEL_MAX_HEIGHT, renderOptionList } from "../../../helpers/option/option-list";
import { FormController } from "../../form-controller";
import { ListWindowController } from "../../list-window-controller";
import { OptionListNavigationController } from "../option-list-navigation-controller";
import { OptionSelectionController } from "../option-selection-controller";
import { OptionSourceController } from "../option-source-controller";

/** The props and events the controller reads from its component. */
export interface OptionListHost extends FormControlHost {
  readonly items?: OptionItem[];
  readonly optionRender?: OptionRender;
  readonly value?: string[];
  readonly defaultValue?: string[];
  readonly multiple: boolean;
  readonly deselectable?: boolean;
  readonly open?: boolean;
  readonly defaultOpen: boolean;
  readonly loopFocus?: boolean;
  readonly overscan: number;
  readonly estimateSize: number;
  readonly valueChange: EventEmitter<{ value: string[]; items: OptionItem[] }>;
  readonly openChange: EventEmitter<{ open: boolean; reason: string }>;
}

interface OptionListControllerOptions {
  /** The rendered root, whose own mutations are not option changes. */
  getRoot: () => HTMLElement | undefined;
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
}

interface OptionListRenderProps {
  /** Announced to assistive technology, and shown when the list is empty. */
  status: string;
  loading?: boolean;
  onDismiss: (event: CustomEvent<PopoverDismissEvent>) => void;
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
      getItems: () => host.items,
      getRenderedRoot: options.getRoot,
      onInvalidate: options.onInvalidate,
    });
    this.selection = new OptionSelectionController(host, {
      getValue: () => host.value,
      getDefaultValue: () => host.defaultValue,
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
      getEstimateSize: () => host.estimateSize,
      fallbackViewportSize: PANEL_MAX_HEIGHT,
      getOverscan: () => host.overscan,
    });
    this.navigation = new OptionListNavigationController(host, {
      getItems: () => this.visibleItems,
      getSelected: () => this.selection.selected,
      getOpen: () => host.open,
      getDefaultOpen: () => host.defaultOpen,
      isDisabled: () => this.form.isDisabled,
      isReadOnly: () => this.form.isReadOnly,
      isLooping: () => host.loopFocus !== false,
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
  }

  get control(): HTMLElement | undefined {
    return this.options.getControl();
  }

  get visibleItems(): readonly OptionItem[] {
    return this.options.filter?.(this.source.items) ?? this.source.items;
  }

  /** Renders the popover and its visible rows. A closed list has no rows. */
  render({ loading, onDismiss, status }: OptionListRenderProps): VNode {
    const { open } = this.navigation;
    const { visibleItems } = this;
    return renderOptionList({
      list: open
        ? this.window.getList(visibleItems)
        : { total: visibleItems.length, entries: [], offset: 0, totalSize: 0 },
      open,
      multiple: this.host.multiple,
      status,
      loading,
      activeValue: this.navigation.activeValue,
      selected: this.selection.selected,
      optionRender: this.host.optionRender,
      viewportRef: this.setViewport,
      onDismiss,
      onScroll: this.handleScroll,
      onRowClick: this.handleRowClick,
      onRowPointerMove: this.handleRowPointerMove,
    });
  }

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
