import type { EventEmitter, VNode } from "@stencil/core";

import {
  AttachInternals,
  Component,
  Element,
  Event,
  h,
  Host,
  Method,
  Mixin,
  Prop,
  State,
  Watch,
} from "@stencil/core";

import type { SliderBounds } from "./slider";

import { FormController, nativeControlValidity } from "../shared/controllers";
import { dataAttr } from "../shared/helpers/aria/attr";
import { clientStyle } from "../shared/helpers/dom/client-style";
import { focusElement } from "../shared/helpers/dom/focus";
import { applyFieldAria, createFieldControl } from "../shared/helpers/field";
import { ControllerHostMixin, FormControlMixin, ShadowStylesMixin } from "../shared/mixins";
import {
  clampSliderValue,
  formatSliderPercent,
  formatSliderValue,
  sliderBounds,
  sliderPercent,
} from "./slider";
import { styles } from "./styles";

/** The axis a slider moves along. */
export type SliderOrientation = "horizontal" | "vertical";

/** The values handed to `valuechange`. */
export interface SliderValueDetails {
  /** The value, or the start of a range. */
  value: number;
  /** The end of a range, present only when `range` is set. */
  endValue?: number;
}

type SliderThumb = "single" | "start" | "end";

/** A single-value or range slider built on native range inputs. */
@Component({
  tag: "qui-slider",
  encapsulation: { type: "shadow" },
})
export class QuiSlider extends Mixin(ShadowStylesMixin, ControllerHostMixin, FormControlMixin) {
  @Element() host!: HTMLQuiSliderElement;
  @AttachInternals() internals!: ElementInternals;

  /** Lower bound of the range. */
  @Prop() min = 0;
  /** Upper bound of the range. */
  @Prop() max = 100;
  /** Amount each step changes the value. */
  @Prop() step = 1;
  /** The controlled value, or the start of a range. */
  @Prop() value?: number;
  /** The initial value for an uncontrolled slider. */
  @Prop() defaultValue?: number;
  /** Shows a second thumb for a range. */
  @Prop() range = false;
  /** The controlled end value of a range. */
  @Prop() valueEnd?: number;
  /** The initial end value for an uncontrolled range. */
  @Prop() defaultValueEnd?: number;
  /** The axis the slider moves along. */
  @Prop() orientation: SliderOrientation = "horizontal";
  /** Accessible name for the slider, or the start thumb of a range. */
  @Prop() accessibleLabel?: string;
  /** Accessible name for the end thumb of a range. Defaults to `accessibleLabel`. */
  @Prop() endAccessibleLabel?: string;
  /** Marks the slider invalid. Ignored while nested in a `qui-field`. */
  @Prop() invalid = false;
  /** Disables the slider. */
  @Prop({ reflect: true }) disabled = false;
  /** Makes the slider read-only. Ignored while nested in a `qui-field`. */
  @Prop() readOnly = false;
  /** Marks the slider required. Ignored while nested in a `qui-field`. */
  @Prop() required = false;

  /** Emitted after every edit. */
  @Event({ eventName: "valuechange" }) valueChange!: EventEmitter<SliderValueDetails>;

  @State() private startValue = 0;
  @State() private endValue = 0;

  private initialStart = 0;
  private initialEnd = 0;
  private startInput?: HTMLInputElement;
  private endInput?: HTMLInputElement;

  protected readonly form = new FormController(this, {
    control: createFieldControl(() => this.startInput),
    state: () => {
      const { start, end } = this.values();
      const values = this.range
        ? [formatSliderValue(start), formatSliderValue(end)]
        : [formatSliderValue(start)];
      return { multiple: this.range, values, validationElement: this.startInput };
    },
    validity: () => {
      const startValidity = nativeControlValidity(this.startInput);
      if (Object.keys(startValidity.flags).length > 0 || !this.range) {
        return startValidity;
      }
      return nativeControlValidity(this.endInput);
    },
    onReset: (): void => {
      this.startValue = this.initialStart;
      this.endValue = this.initialEnd;
      this.syncInputs();
    },
    onRestore: (values): void => {
      const restoredStart = Number(values.at(0));
      if (Number.isFinite(restoredStart)) {
        this.startValue = restoredStart;
      }
      const restoredEnd = Number(values.at(1));
      if (this.range && Number.isFinite(restoredEnd)) {
        this.endValue = restoredEnd;
      }
      this.syncInputs();
    },
  });

  componentWillLoad(): void {
    const bounds = this.bounds;
    this.initialStart = clampSliderValue(this.defaultValue ?? this.value ?? bounds.min, bounds);
    this.initialEnd = clampSliderValue(this.defaultValueEnd ?? this.valueEnd ?? bounds.max, bounds);
    this.startValue = this.initialStart;
    this.endValue = this.initialEnd;
  }

  componentDidRender(): void {
    super.componentDidRender();
    applyFieldAria(this.startInput, this.form.fieldApi);
    if (this.range) {
      applyFieldAria(this.endInput, this.form.fieldApi);
    }
    this.syncInputs();
  }

  @Watch("min")
  @Watch("max")
  @Watch("step")
  @Watch("range")
  @Watch("disabled")
  @Watch("required")
  @Watch("readOnly")
  @Watch("invalid")
  syncForm(): void {
    this.form.sync();
    this.syncInputs();
  }

  /** Moves focus to the internal native input. */
  @Method()
  async focusControl(options?: FocusOptions): Promise<void> {
    await focusElement(this.host, () => this.startInput, options);
  }

  /** Returns the current value, or `[start, end]` for a range. */
  @Method()
  async getValue(): Promise<number | [number, number]> {
    const { start, end } = this.values();
    return this.range ? [start, end] : start;
  }

  private get bounds(): SliderBounds {
    return sliderBounds(this.min, this.max, this.step);
  }

  /** The displayed values, with controlled props taking precedence over internal state. */
  private values(bounds = this.bounds): { start: number; end: number } {
    const start = clampSliderValue(this.value ?? this.startValue, bounds);
    if (!this.range) {
      return { start, end: start };
    }
    const end = Math.max(start, clampSliderValue(this.valueEnd ?? this.endValue, bounds));
    return { start, end };
  }

  private get isEditable(): boolean {
    return !this.form.isDisabled && !this.form.isReadOnly;
  }

  private syncInputs(bounds = this.bounds): void {
    const { start, end } = this.values(bounds);
    const startText = formatSliderValue(start);
    if (this.startInput !== undefined && this.startInput.value !== startText) {
      this.startInput.value = startText;
    }
    if (this.range && this.endInput !== undefined) {
      const endText = formatSliderValue(end);
      if (this.endInput.value !== endText) {
        this.endInput.value = endText;
      }
    }
  }

  private commitValues(start: number, end: number): void {
    this.startValue = start;
    if (this.range) {
      this.endValue = end;
    }
    this.valueChange.emit(this.range ? { value: start, endValue: end } : { value: start });
    this.form.sync();
    this.syncInputs();
  }

  private applyThumbValue(thumb: SliderThumb, rawValue: number): void {
    const bounds = this.bounds;
    const current = this.values(bounds);
    const value = clampSliderValue(rawValue, bounds);
    const nextStart = this.range
      ? thumb === "end"
        ? current.start
        : Math.min(value, current.end)
      : value;
    const nextEnd = this.range
      ? thumb === "end"
        ? Math.max(value, current.start)
        : current.end
      : value;
    if (nextStart === current.start && nextEnd === current.end) {
      this.syncInputs(bounds);
      return;
    }
    this.commitValues(nextStart, nextEnd);
  }

  private readonly handleNativeInput = (thumb: SliderThumb, event: Event): void => {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement)) {
      return;
    }
    if (!this.isEditable) {
      this.syncInputs();
      return;
    }
    if (Number.isFinite(input.valueAsNumber)) {
      this.applyThumbValue(thumb, input.valueAsNumber);
    }
  };

  // WebKit keeps horizontal range arrows physical in right-to-left text.
  private readonly handleKeyDown = (thumb: SliderThumb, event: KeyboardEvent): void => {
    const { altKey, ctrlKey, key, metaKey } = event;
    if (
      this.orientation !== "horizontal" ||
      (key !== "ArrowLeft" && key !== "ArrowRight") ||
      altKey ||
      ctrlKey ||
      metaKey ||
      !this.host.matches(":dir(rtl)")
    ) {
      return;
    }
    event.preventDefault();
    if (!this.isEditable) {
      return;
    }
    const { start, end } = this.values();
    const current = thumb === "end" ? end : start;
    const delta = (key === "ArrowLeft" ? 1 : -1) * this.bounds.step;
    this.applyThumbValue(thumb, current + delta);
  };

  // WebKit does not focus a range input whose thumb alone takes pointer events.
  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (!this.range || event.button !== 0 || this.form.isDisabled) {
      return;
    }
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      target.focus({ preventScroll: true });
    } else {
      this.startInput?.focus({ preventScroll: true });
    }
  };

  private renderInput(
    thumb: SliderThumb,
    value: number,
    label: string | undefined,
    bounds: SliderBounds,
  ): VNode {
    return (
      <input
        {...this.form.controlProps}
        ref={(el) => {
          if (thumb === "end") {
            this.endInput = el ?? undefined;
          } else {
            this.startInput = el ?? undefined;
          }
        }}
        class={styles.input}
        part="input"
        type="range"
        min={formatSliderValue(bounds.min)}
        max={formatSliderValue(bounds.max)}
        step={formatSliderValue(bounds.step)}
        value={formatSliderValue(value)}
        aria-label={label}
        aria-readonly={this.form.isReadOnly ? "true" : undefined}
        onInput={(event) => {
          this.handleNativeInput(thumb, event);
        }}
        onKeyDown={(event) => {
          this.handleKeyDown(thumb, event);
        }}
      />
    );
  }

  render(): VNode {
    const bounds = this.bounds;
    const { start, end } = this.values(bounds);
    const startPercent = this.range ? sliderPercent(start, bounds) : 0;
    const endPercent = sliderPercent(this.range ? end : start, bounds);
    const fillFrom = formatSliderPercent(startPercent);
    const fillSize = formatSliderPercent(Math.max(0, endPercent - startPercent));
    const startLabel = this.accessibleLabel === "" ? undefined : this.accessibleLabel;
    const endLabelValue = this.endAccessibleLabel ?? this.accessibleLabel;
    const endLabel = endLabelValue === "" ? undefined : endLabelValue;

    return (
      <Host class={styles.host}>
        <div
          part="root"
          class={styles.root}
          data-orientation={this.orientation}
          data-range={dataAttr(this.range)}
          data-disabled={dataAttr(this.form.isDisabled)}
          data-invalid={dataAttr(this.form.isInvalid)}
          data-readonly={dataAttr(this.form.isReadOnly)}
          data-from={fillFrom}
          data-size={fillSize}
          style={clientStyle({
            "--slider-from": `${fillFrom}%`,
            "--slider-size": `${fillSize}%`,
          })}
          onPointerDown={this.handlePointerDown}
        >
          <div part="track" class={styles.track}>
            <div part="fill" class={styles.fill} />
          </div>
          {this.renderInput(this.range ? "start" : "single", start, startLabel, bounds)}
          {this.range ? this.renderInput("end", end, endLabel, bounds) : null}
        </div>
      </Host>
    );
  }
}
