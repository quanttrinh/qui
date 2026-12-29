import type { VNode } from "@stencil/core";

import { h } from "@stencil/core";

import { VisibilityIcon, VisibilityOffIcon } from "../qui-icon/icons";
import { styles } from "../shared/mixins/masked-input/styles";

interface PasswordToggleProps {
  readonly visible: boolean;
  readonly disabled: boolean;
  readonly onToggle: () => void;
}

/** Renders the show/hide password button. */
export function renderPasswordToggle({ visible, disabled, onToggle }: PasswordToggleProps): VNode {
  return (
    <button
      type="button"
      part="visibility-trigger"
      aria-label={visible ? "Hide password" : "Show password"}
      aria-pressed={visible ? "true" : "false"}
      class={styles.trigger}
      disabled={disabled}
      onMouseDown={(event) => {
        event.preventDefault();
      }}
      onClick={onToggle}
    >
      {visible ? (
        <VisibilityIcon class={styles.triggerIcon} />
      ) : (
        <VisibilityOffIcon class={styles.triggerIcon} />
      )}
    </button>
  );
}
