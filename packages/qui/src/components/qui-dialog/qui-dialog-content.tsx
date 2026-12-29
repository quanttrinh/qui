import type { VNode } from "@stencil/core";

import { Mixin, Component, Element, h, Host, State } from "@stencil/core";

import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import type { DialogContext, DialogControl } from "./context";

import { ContextPartController } from "../shared/controllers";
import { ControllerHostMixin, ShadowStylesMixin } from "../shared/mixins";
import { dialogContext } from "./context";
import { applyDialogAria } from "./dialog-aria";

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
    p: "6",
    rounded: "3xl",
    bgColor: `var(--qui-dialog-surface-color, ${token("colors.surfaceContainerHigh")})`,
    shadow: "xl",
    color: `var(--qui-dialog-text-color, ${token("colors.onSurface")})`,
  }),
};

/**
 * The native `<dialog>` surface for `qui-dialog`.
 *
 * @slot - Dialog title, description, body, and actions.
 */
@Component({
  tag: "qui-dialog-content",
  encapsulation: { type: "shadow" },
  // Hide slotted content until the element is defined; SSR hosts carry `.hydrated`.
  globalStyle: "qui-dialog-content:not(:defined):not(.hydrated) { display: none !important; }",
})
export class QuiDialogContent extends Mixin(ShadowStylesMixin, ControllerHostMixin) {
  @Element() host!: HTMLQuiDialogContentElement;

  @State() private dialogRole: "dialog" | "alertdialog" = "dialog";
  @State() private dialogLabel?: string;

  protected readonly contextPart = new ContextPartController(this, {
    context: dialogContext,
    update: (): void => {
      this.applyDialogAttributes();
    },
    setup: () => {
      this.registerControl();
      return () => {
        this.unregister?.();
        this.unregister = undefined;
      };
    },
  });

  private unregister?: () => void;
  private dialogEl?: HTMLDialogElement;
  private modalState?: boolean;
  private appliedDialog?: HTMLDialogElement;
  private appliedTitle?: HTMLElement;
  private appliedDescription?: HTMLElement;

  private get dialogContext(): DialogContext | undefined {
    return this.contextPart.context;
  }

  componentDidLoad(): void {
    super.componentDidLoad();
    // The native <dialog> ref does not exist during componentWillLoad.
    // The first registration therefore waits until after the initial render.
    this.registerControl();
    this.applyDialogAttributes();
  }

  componentDidRender(): void {
    this.applyDialogAttributes();
  }

  private registerControl(): void {
    const context = this.dialogContext;
    if (!context || this.unregister || !this.dialogEl) {
      return;
    }
    this.unregister = context.register(this.control());
  }

  private control(): DialogControl {
    return {
      show: (modal) => {
        this.showDialog(modal);
      },
      close: (returnValue) => {
        this.dialogEl?.close(returnValue ?? "");
      },
      isOpen: () => this.dialogEl?.open ?? false,
      setModal: (modal) => {
        this.setModal(modal);
      },
      setRole: (role) => {
        this.dialogRole = role;
      },
      setLabel: (label) => {
        this.dialogLabel = label;
      },
    };
  }

  private showDialog(modal: boolean): void {
    const dialog = this.dialogEl;
    if (!dialog || dialog.open) {
      return;
    }
    this.modalState = modal;
    if (modal) {
      dialog.showModal();
    } else {
      dialog.show();
    }
    this.dialogContext?.notifyOpen(true, "");
  }

  private setModal(modal: boolean): void {
    const dialog = this.dialogEl;
    if (!dialog || !dialog.open || this.modalState === modal) {
      this.modalState = modal;
      return;
    }
    this.modalState = modal;
    // Changing modality requires reopening the native dialog.
    dialog.close();
    if (modal) {
      dialog.showModal();
    } else {
      dialog.show();
    }
  }

  private applyDialogAttributes(): void {
    const dialog = this.dialogEl;
    const context = this.dialogContext;
    if (!dialog || !context) {
      return;
    }

    // Native light dismiss and Escape handling, for modal and non-modal dialogs.
    // `onCancel` still blocks Escape when only outside clicks may close.
    dialog.closedBy = context.closeOnInteractOutside()
      ? "any"
      : context.closeOnEscape()
        ? "closerequest"
        : "none";

    const title = context.titleHost();
    const description = context.descriptionHost();
    if (
      dialog !== this.appliedDialog ||
      title !== this.appliedTitle ||
      description !== this.appliedDescription
    ) {
      this.appliedDialog = dialog;
      this.appliedTitle = title;
      this.appliedDescription = description;
      applyDialogAria(dialog, context);
    }
  }

  render(): VNode {
    return (
      <Host class={styles.host}>
        <dialog
          ref={(el) => {
            this.dialogEl = el;
          }}
          class={styles.dialog}
          part="dialog"
          role={this.dialogRole}
          aria-label={this.dialogLabel === "" ? undefined : this.dialogLabel}
          onClose={() => {
            // Reopening can queue a close event after the dialog is already open again.
            if (this.dialogEl?.open) {
              return;
            }
            const returnValue = this.dialogEl?.returnValue ?? "";
            this.dialogContext?.notifyOpen(false, returnValue);
          }}
          onCancel={(event) => {
            if (this.dialogContext?.closeOnEscape() === false) {
              event.preventDefault();
            } else {
              this.dialogContext?.notifyCancel();
            }
          }}
        >
          <div class={styles.surface} part="content">
            <slot />
          </div>
        </dialog>
      </Host>
    );
  }
}
