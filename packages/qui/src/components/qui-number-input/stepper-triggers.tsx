import type { VNode } from "@stencil/core";

import { h } from "@stencil/core";

import { AddIcon, RemoveIcon } from "../shared/helpers/icons";
import { styles } from "./styles";

interface NumberStepperViewProps {
  readonly canIncrement: boolean;
  readonly canDecrement: boolean;
  readonly onStartHold: (direction: 1 | -1) => void;
  readonly onStopHold: () => void;
  readonly onStep: (direction: 1 | -1) => void;
}

interface StepperTriggerProps extends NumberStepperViewProps {
  readonly direction: 1 | -1;
  readonly disabled: boolean;
}

/** Hidden from screen readers and Tab, as in a native number input. The arrow keys do the same. */
function renderStepperTrigger(props: StepperTriggerProps): VNode {
  const { direction, disabled, onStartHold, onStopHold, onStep } = props;
  const Icon = direction > 0 ? AddIcon : RemoveIcon;

  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden="true"
      part={direction > 0 ? "increment-trigger" : "decrement-trigger"}
      class={styles.stepper}
      disabled={disabled}
      onPointerDown={() => {
        onStartHold(direction);
      }}
      onPointerUp={onStopHold}
      onPointerCancel={onStopHold}
      onPointerLeave={onStopHold}
      onMouseDown={(event) => {
        event.preventDefault();
      }}
      onClick={(event) => {
        if (event.detail === 0) {
          onStep(direction);
        }
      }}
    >
      <Icon class={styles.stepperIcon} />
    </button>
  );
}

export function renderNumberStepper(props: NumberStepperViewProps): VNode {
  return (
    <div part="number-triggers" class={styles.numberTriggers}>
      {renderStepperTrigger({
        ...props,
        direction: -1,
        disabled: !props.canDecrement,
      })}
      {renderStepperTrigger({
        ...props,
        direction: 1,
        disabled: !props.canIncrement,
      })}
    </div>
  );
}
