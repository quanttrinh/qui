import type { EventEmitter, VNode } from "@stencil/core";

import {
  Build,
  Mixin,
  Component,
  Element,
  Event,
  h,
  Host,
  Listen,
  Method,
  Prop,
} from "@stencil/core";

import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import type { DialogContext, DialogRole } from "./context";

import { ContextProviderController } from "../shared/controllers";
import { setAriaDescribedBy, setAriaLabelledBy } from "../shared/helpers/aria/aria";
import { lockDocumentScroll } from "../shared/helpers/dom/scroll-lock";
import { KeyedHostRegistry } from "../shared/helpers/keyed-host-registry";
import { ControllerHostMixin, ShadowStylesMixin } from "../shared/mixins";
import { dialogContext } from "./context";

const styles = {
  host: css({ display: "contents" }),
  dialog: css({
    m: "auto",
    p: 0,
    borderWidth: 0,
    bgColor: "transparent",
    maxW: "none",
    maxH: "none",
    color: `var(--qui-dialog-text-color, ${token("colors.onSurface")})`,
    outlineStyle: "none",
    // Keeps the surface shadow from being clipped; the surface scrolls itself.
    overflow: "visible",
    "&::backdrop": {
      bgColor: `var(--qui-dialog-backdrop-color, ${token("colors.scrim")})`,
      opacity: 0.32,
    },
    "&:focus-visible": {
      outlineStyle: "none",
    },
  }),
  surface: css({
    display: "flex",
    flexDir: "column",
    gap: "4",
    w: "full",
    minW: "72",
    maxW: "xl",
    maxH: "calc(100dvh - 2rem)",
    overflowY: "auto",
    p: "4.5",
    borderWidth: "1px",
    borderColor: "outlineVariant",
    rounded: "dialog",
    bgColor: `var(--qui-dialog-surface-color, ${token("colors.surfaceContainer")})`,
    shadow: "dialog",
    color: `var(--qui-dialog-text-color, ${token("colors.onSurface")})`,
  }),
};

/**
 * Dialog backed by the native `<dialog>` element. Compose with
 * `qui-dialog-trigger`, `qui-dialog-title`, `qui-dialog-description`,
 * `qui-dialog-actions`, and `qui-dialog-close`.
 *
 * @slot trigger - Content that stays on the page, such as `qui-dialog-trigger`.
 * @slot - Dialog title, description, body, and actions.
 */
@Component({
  tag: "qui-dialog",
  encapsulation: { type: "shadow" },
  // Hide slotted content until the element is defined; SSR hosts carry `.hydrated`.
  globalStyle: "qui-dialog:not(:defined):not(.hydrated) { display: none !important; }",
})
export class QuiDialog extends Mixin(ShadowStylesMixin, ControllerHostMixin) {
  @Element() host!: HTMLQuiDialogElement;

  /** The controlled open state. */
  @Prop() open?: boolean;
  /** The initial open state. */
  @Prop() defaultOpen = false;
  /** Uses modal behavior (`showModal`) instead of non-modal (`show`). */
  @Prop() modal?: boolean;
  /** Whether Escape closes the dialog. */
  @Prop() closeOnEscape?: boolean;
  /** Whether clicking outside closes the dialog. */
  @Prop() closeOnInteractOutside?: boolean;
  /** Whether page scrolling is prevented while a modal dialog is open. */
  @Prop() preventScroll?: boolean;
  /** The dialog ARIA role. */
  @Prop() dialogRole: DialogRole = "dialog";
  /** Accessible label when no title is rendered. */
  @Prop() dialogLabel?: string;

  /** Emitted whenever the open state changes. */
  @Event({ eventName: "openchange" }) openChange!: EventEmitter<{
    open: boolean;
    returnValue: string;
  }>;

  /** Emitted when the native dialog fires `cancel`. */
  @Event({ eventName: "dialogcancel" }) dialogCancel!: EventEmitter<void>;

  private dialogEl?: HTMLDialogElement;
  /** The open state while the `open` prop is unset. */
  private openState = false;
  /** The open state last applied to the native dialog. */
  private shown = false;
  /** The state last emitted, so an owner answering a request is not told twice. */
  private announced = { open: false, returnValue: "" };
  private releaseScrollLock?: () => void;

  private readonly context: DialogContext = {
    parts: new KeyedHostRegistry(() => {
      this.syncAria();
    }),
    isOpen: () => this.isOpen,
    request: (open) => {
      this.request(open);
    },
  };
  private readonly provider = new ContextProviderController(
    this,
    dialogContext,
    () => this.context,
  );

  connectedCallback(): void {
    super.connectedCallback();
    // A removed dialog leaves the top layer, so show it again.
    this.syncDialog();
  }

  componentWillLoad(): void {
    this.openState = this.defaultOpen;
    super.componentWillLoad();
  }

  componentDidRender(): void {
    super.componentDidRender();
    this.syncAria();
    this.syncDialog();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.syncScrollLock();
  }

  /** Opens the dialog. */
  @Method()
  async show(): Promise<void> {
    await Promise.resolve();
    this.request(true);
  }

  /** Closes the dialog. */
  @Method()
  async close(returnValue = ""): Promise<void> {
    await Promise.resolve();
    this.request(false, returnValue);
  }

  /** Whether the dialog is currently open. */
  @Method()
  async isDialogOpen(): Promise<boolean> {
    await Promise.resolve();
    return this.isOpen;
  }

  /** The `open` prop when set, otherwise the internal state. */
  private get isOpen(): boolean {
    return this.open ?? this.openState;
  }

  private get isModal(): boolean {
    return this.modal !== false;
  }

  /** Opens or closes, or only emits while the `open` prop is set. */
  private request(open: boolean, returnValue = ""): void {
    if (open === this.isOpen) {
      return;
    }
    if (this.open == null) {
      this.openState = open;
    }
    this.announce(open, returnValue);
    if (this.isOpen === open) {
      this.syncDialog();
    }
  }

  private announce(open: boolean, returnValue: string): void {
    this.announced = { open, returnValue };
    this.openChange.emit({ open, returnValue });
  }

  /** Brings the native dialog in line with the open state and modality. */
  private syncDialog(): void {
    const { dialogEl: dialog, isModal, isOpen } = this;
    if (Build.isServer || dialog === undefined || !dialog.isConnected) {
      return;
    }
    if (dialog.open && !isOpen) {
      dialog.close(this.announced.open ? "" : this.announced.returnValue);
    } else if (dialog.open && dialog.matches(":modal") !== isModal) {
      // Changing modality requires reopening the native dialog.
      dialog.close();
    }
    if (isOpen && !dialog.open) {
      if (isModal) {
        dialog.showModal();
      } else {
        dialog.show();
      }
    }
    this.syncScrollLock();
    if (this.shown === isOpen) {
      return;
    }
    this.shown = isOpen;
    this.openState = isOpen;
    this.provider.notify();
    if (this.announced.open !== isOpen) {
      this.announce(isOpen, "");
    }
  }

  private syncScrollLock(): void {
    if (Build.isServer) {
      return;
    }
    if (this.isOpen && this.isModal && this.preventScroll !== false && this.host.isConnected) {
      this.releaseScrollLock ??= lockDocumentScroll(document);
      return;
    }
    this.releaseScrollLock?.();
    this.releaseScrollLock = undefined;
  }

  private syncAria(): void {
    const { dialogEl } = this;
    if (dialogEl === undefined) {
      return;
    }
    const { parts } = this.context;
    const title = parts.get("title");
    const description = parts.get("description");
    setAriaLabelledBy(dialogEl, title === undefined ? [] : [title]);
    setAriaDescribedBy(dialogEl, description === undefined ? [] : [description]);
  }

  /**
   * Keeps Escape from closing the dialog. `closedby` cannot allow outside clicks
   * alone, and both send the same `cancel` event. An Escape meant for another
   * dialog, such as one opened on top, is left alone.
   */
  @Listen("keydown", { target: "document" })
  blockEscape(event: KeyboardEvent): void {
    if (event.key !== "Escape" || this.closeOnEscape !== false || !this.isOpen) {
      return;
    }
    const target = event.composedPath().find((node) => node instanceof HTMLDialogElement);
    if (target === undefined || target === this.dialogEl) {
      event.preventDefault();
    }
  }

  private readonly handleClose = (): void => {
    const { dialogEl: dialog } = this;
    // Closing through `syncDialog()` also queues this event; nothing is left to do.
    if (dialog === undefined || dialog.open || !this.isOpen) {
      return;
    }
    // The browser closed the dialog itself: a repeated Escape cannot be cancelled.
    this.request(false, dialog.returnValue);
    // Give an owner that sets `open` a turn to accept that, then show it again.
    setTimeout(() => {
      this.syncDialog();
    });
  };

  private readonly handleCancel = (event: globalThis.Event): void => {
    // A slotted file input also fires a bubbling `cancel`.
    if (event.target !== this.dialogEl) {
      return;
    }
    this.dialogCancel.emit();
    // An uncancelable `cancel` is followed by `close`, which reports it.
    if (this.open === true && event.cancelable) {
      event.preventDefault();
      this.request(false);
    }
  };

  render(): VNode {
    const closesOnEscape = this.closeOnEscape !== false;
    return (
      <Host class={styles.host}>
        <slot name="trigger" />
        <dialog
          ref={(el) => {
            this.dialogEl = el;
          }}
          class={styles.dialog}
          part="dialog"
          role={this.dialogRole}
          aria-label={this.dialogLabel === "" ? undefined : this.dialogLabel}
          // Native light dismiss and Escape handling, for modal and non-modal
          // dialogs. `blockEscape` covers outside clicks without Escape.
          closedby={
            this.closeOnInteractOutside === false
              ? closesOnEscape
                ? "closerequest"
                : "none"
              : "any"
          }
          onClose={this.handleClose}
          onCancel={this.handleCancel}
        >
          <div class={styles.surface} part="content">
            <slot />
          </div>
        </dialog>
      </Host>
    );
  }
}
