import type { VNode } from "@stencil/core";

import { Build, Mixin, Component, Element, h, Host, Prop, State } from "@stencil/core";

import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import { ContextPartController } from "../shared/controllers";
import { setAriaLabelledBy } from "../shared/helpers/aria/aria";
import { ControllerHostMixin, ShadowStylesMixin } from "../shared/mixins";
import { focusRing } from "../shared/styles";
import { tabsContext } from "./context";
import { hasFocusableDescendant } from "./focusable";

const styles = {
  host: css({ display: "contents" }),
  panel: css({
    flex: "1",
    py: "3",
    outlineStyle: "none",
    fontSize: "sm",
    color: `var(--qui-tabs-panel-text-color, ${token("colors.onSurfaceVariant")})`,
    // Defers layout/paint of off-screen panels. Inactive panels are also hidden,
    // So this mainly helps long, active panels below the fold.
    contentVisibility: "auto",
    containIntrinsicSize: "auto 100px",
    "&[data-orientation=vertical]": { py: "0", ps: "4" },
    "&:focus-visible": focusRing,
  }),
};

/**
 * A tab panel. Must be inside `qui-tabs`.
 *
 * @slot - Panel content.
 */
@Component({
  tag: "qui-tab-panel",
  encapsulation: { type: "shadow" },
  // Hide slotted content until the element is defined; SSR hosts carry `.hydrated`.
  globalStyle: "qui-tab-panel:not(:defined):not(.hydrated) { display: none !important; }",
})
export class QuiTabPanel extends Mixin(ShadowStylesMixin, ControllerHostMixin) {
  @Element() host!: HTMLQuiTabPanelElement;

  /** The value linking this panel to its trigger. */
  @Prop() value!: string;

  @State() private tabbable = false;

  private panelEl?: HTMLDivElement;
  private contentObserver?: MutationObserver;
  private frame?: number;

  protected readonly contextPart = new ContextPartController(this, {
    context: tabsContext,
    select: (tabs) => ({
      selected: tabs?.isSelected(this.value) ?? false,
      orientation: tabs?.props.orientation ?? "horizontal",
      trigger: tabs?.triggers.get(this.value)?.host,
    }),
  });

  componentDidRender(): void {
    super.componentDidRender();
    this.contextPart.register([this.value], (tabs) => tabs.panels.register(this.value, this.host));
    const { selected, trigger } = this.contextPart.selected;
    if (this.panelEl !== undefined) {
      setAriaLabelledBy(this.panelEl, trigger === undefined ? [] : [trigger]);
    }
    if (selected) {
      this.watchContent();
    } else {
      this.unwatchContent();
    }
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.unwatchContent();
  }

  /** A panel is a tab stop only while nothing inside it can take focus. */
  private watchContent(): void {
    if (!Build.isBrowser || this.contentObserver !== undefined) {
      return;
    }
    const sync = (): void => {
      this.tabbable = !hasFocusableDescendant(this.host);
    };
    // Any attribute can change focusability (`href`, `contenteditable`, ...).
    this.contentObserver = new MutationObserver(sync);
    this.contentObserver.observe(this.host, { subtree: true, childList: true, attributes: true });
    // Nested custom elements attach their shadow roots by the next frame.
    this.frame = requestAnimationFrame(sync);
  }

  private unwatchContent(): void {
    this.contentObserver?.disconnect();
    this.contentObserver = undefined;
    if (this.frame !== undefined) {
      cancelAnimationFrame(this.frame);
      this.frame = undefined;
    }
  }

  render(): VNode {
    const { orientation, selected } = this.contextPart.selected;

    return (
      <Host class={styles.host}>
        <div
          ref={(el) => {
            this.panelEl = el;
          }}
          role="tabpanel"
          tabIndex={this.tabbable ? 0 : undefined}
          hidden={!selected}
          data-orientation={orientation}
          class={styles.panel}
          part="panel"
        >
          <slot />
        </div>
      </Host>
    );
  }
}
