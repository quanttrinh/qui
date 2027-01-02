import type { MixedInCtor, VNode } from "@stencil/core";

import { h, State } from "@stencil/core";

import type { FormValidity } from "../../controllers";
import type { ControllerHostMixinInstance } from "../controller-host";
import type { InputMask, MaskedInputMixinInstance } from "../masked-input";

import { nativeControlValidity } from "../../controllers";
import { PopoverController, renderPopoverPanel } from "../../controllers/popover-controller";
import { setAriaLabelledBy } from "../../helpers/aria/aria";
import { editText } from "../../helpers/dom/edit";
import { hostLocale, validLocale } from "../../helpers/locale";
import { styles as fieldStyles } from "../masked-input/styles";

/** A mask that follows a locale. Its plain value is the one a native date or time input uses. */
export interface PickerMask extends InputMask {
  readonly locale: string;
  /** The expected format, such as `mm/dd/yyyy`. */
  readonly placeholder: string;
}

export interface PickerInputMixinInstance extends MaskedInputMixinInstance {
  componentDidRender(): void;
  open: boolean;
  /** The complete plain value, or an empty string. */
  readonly picked: string;
  close(restoreFocus: boolean): void;
  /** Writes a plain value as if it was typed. */
  pick(value: string): void;
  resolveLocale(preferred?: string): string;
  inputValidity(): FormValidity;
  /** Closes when Tab leaves the popup. The button closes it by itself. */
  readonly handleFocusOut: (event: FocusEvent) => void;
  /** Renders the text input, the button that opens the popup, and the popup while it is open. */
  renderPicker(options: PickerOptions): VNode;
}

interface PickerOptions {
  /** Names the button when it is not in a field. */
  readonly label: string;
  readonly icon: (props: { class?: string }) => VNode;
  readonly inputMode: "numeric" | "text";
  readonly popup: (ref: (element?: HTMLElement) => void) => VNode;
}

/** Members the mixin reads from the component it is composed into. */
interface PickerInputBase extends MaskedInputMixinInstance, ControllerHostMixinInstance {
  componentDidRender(): void;
  /** The native input type that checks the value. */
  readonly pickerType: "date" | "time";
  min?: string;
  max?: string;
  getInputMask(): PickerMask;
  /** Runs before the popup opens. */
  prepareOpen(): void;
}

/** Shared by inputs with a popup to pick from. List it before `MaskedInputMixin`. */
const PickerInputMixin = (Base: MixedInCtor): MixedInCtor<PickerInputMixinInstance> => {
  // The component supplies these members; `Mixin()` only passes a plain base.
  const ComponentBase = Base as MixedInCtor<PickerInputBase>;
  class PickerInput extends ComponentBase {
    @State() open = false;

    private triggerEl?: HTMLButtonElement;
    private popoverPanelEl?: HTMLDivElement;
    /** Null once the popup is closed. */
    private popupEl?: HTMLElement | null;
    /** Never shown: the browser checks the value with it, and words the message. */
    private plainInput?: HTMLInputElement;
    private inputFocused = false;

    protected readonly popover = new PopoverController(this, {
      isOpen: () => this.open,
      getPanel: () => this.popoverPanelEl,
      getAnchor: () => this.triggerEl,
      onDismiss: ({ reason }) => {
        this.close(reason === "escape");
      },
    });

    componentDidRender(): void {
      super.componentDidRender();
      // The field's label also names the button and the popup.
      const label = this.form.fieldApi?.parts("label").slice(0, 1) ?? [];
      for (const element of [this.triggerEl, this.popupEl]) {
        if (element != null) {
          setAriaLabelledBy(element, label);
        }
      }
    }

    private readonly setPopup = (element?: HTMLElement): void => {
      this.popupEl = element;
    };

    get picked(): string {
      return this.getInputMask().unmask(this.text);
    }

    resolveLocale(preferred?: string): string {
      return (
        validLocale(hostLocale(this.hostElement, preferred)) ??
        Intl.DateTimeFormat().resolvedOptions().locale
      );
    }

    inputValidity(): FormValidity {
      const { inputEl, picked, text } = this;
      const native = nativeControlValidity(inputEl);
      if (inputEl === undefined || !inputEl.validity.valid || text === "") {
        return native;
      }
      if (picked === "" && this.inputFocused) {
        return native;
      }
      this.plainInput ??= this.hostElement.ownerDocument.createElement("input");
      this.plainInput.type = this.pickerType;
      this.plainInput.min = this.min ?? "";
      this.plainInput.max = this.max ?? "";
      this.plainInput.required = true;
      this.plainInput.value = picked;
      const flags = picked === "" ? { badInput: true } : undefined;
      return { ...nativeControlValidity(this.plainInput, flags), element: inputEl };
    }

    close(restoreFocus: boolean): void {
      if (restoreFocus) {
        this.triggerEl?.focus();
      }
      this.open = false;
    }

    pick(value: string): void {
      if (this.inputEl !== undefined) {
        editText(this.inputEl, this.getInputMask().format(value).masked);
      }
    }

    private readonly handleFocusChange = (event: FocusEvent): void => {
      this.inputFocused = event.type === "focus";
      this.form.sync();
    };

    private readonly handleTriggerClick = (): void => {
      if (this.open) {
        this.close(false);
        return;
      }
      this.prepareOpen();
      this.open = true;
    };

    readonly handleFocusOut = (event: FocusEvent): void => {
      const { currentTarget, relatedTarget } = event;
      if (
        currentTarget instanceof Node &&
        relatedTarget instanceof Node &&
        relatedTarget !== this.triggerEl &&
        !currentTarget.contains(relatedTarget)
      ) {
        this.close(false);
      }
    };

    renderPicker({ icon: Icon, inputMode, label, popup }: PickerOptions): VNode {
      const { open } = this;
      return this.renderField(
        {
          type: "text",
          inputMode,
          placeholder: this.placeholder ?? this.getInputMask().placeholder,
          onFocus: this.handleFocusChange,
          onBlur: this.handleFocusChange,
        },
        [
          <button
            key="trigger"
            ref={(element) => {
              this.triggerEl = element;
            }}
            type="button"
            part="picker-trigger"
            aria-label={label}
            aria-haspopup="dialog"
            aria-expanded={open ? "true" : "false"}
            class={fieldStyles.trigger}
            disabled={!this.isEditable}
            onClick={this.handleTriggerClick}
          >
            <Icon class={fieldStyles.triggerIcon} />
          </button>,
          renderPopoverPanel(
            {
              key: "popover",
              open,
              placement: "bottom-end",
              panelRef: (element) => {
                this.popoverPanelEl = element;
              },
            },
            open && popup(this.setPopup),
          ),
        ],
      );
    }
  }
  return PickerInput;
};

export { PickerInputMixin };
