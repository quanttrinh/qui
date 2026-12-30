import type { VNode } from "@stencil/core";

import { h } from "@stencil/core";

import { AddIcon, RemoveIcon } from "../qui-icon/icons";
import { styles } from "./styles";

interface NumberStepperViewProps {
  readonly canIncrement: boolean;
  readonly canDecrement: boolean;
  readonly incrementLabel: string;
  readonly decrementLabel: string;
  readonly onStartHold: (direction: 1 | -1) => void;
  readonly onStopHold: () => void;
  readonly onStep: (direction: 1 | -1) => void;
}

interface StepperTriggerProps extends NumberStepperViewProps {
  readonly direction: 1 | -1;
  readonly label: string;
  readonly disabled: boolean;
}

function renderStepperTrigger(props: StepperTriggerProps): VNode {
  const { direction, disabled, label, onStartHold, onStopHold, onStep } = props;
  const Icon = direction > 0 ? AddIcon : RemoveIcon;

  return (
    <button
      type="button"
      part={direction > 0 ? "increment-trigger" : "decrement-trigger"}
      aria-label={label}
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
        label: props.decrementLabel,
        disabled: !props.canDecrement,
      })}
      {renderStepperTrigger({
        ...props,
        direction: 1,
        label: props.incrementLabel,
        disabled: !props.canIncrement,
      })}
    </div>
  );
}
