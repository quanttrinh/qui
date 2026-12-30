import type { VNode } from "@stencil/core";

import { h } from "@stencil/core";

import { VisibilityIcon, VisibilityOffIcon } from "../qui-icon/icons";
import { styles } from "../shared/mixins/masked-input/styles";

interface PasswordToggleProps {
  /** Stays the same in both states, because `aria-pressed` already tells them apart. */
  readonly label: string;
  readonly visible: boolean;
  readonly disabled: boolean;
  readonly onToggle: () => void;
}

export function renderPasswordToggle({
  label,
  visible,
  disabled,
  onToggle,
}: PasswordToggleProps): VNode {
  return (
    <button
      type="button"
      part="visibility-trigger"
      aria-label={label}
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
