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
  private rootEl?: HTMLElement;
  private trackEl?: HTMLElement;
  private startInput?: HTMLInputElement;
  private endInput?: HTMLInputElement;
  private activePointer?: { id: number; thumb: SliderThumb };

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

  private get isRtl(): boolean {
    return this.trackEl !== undefined && getComputedStyle(this.trackEl).direction === "rtl";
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

  private readonly handleKeyDown = (thumb: SliderThumb, event: KeyboardEvent): void => {
    const { altKey, ctrlKey, key, metaKey } = event;
    if (altKey || ctrlKey || metaKey) {
      return;
    }
    const bounds = this.bounds;
    const current = this.values(bounds);
    const active = thumb === "end" ? current.end : current.start;
    const pageStep = Math.max(bounds.step, (bounds.max - bounds.min) / 10);
    let next: number | undefined;
    if (key === "Home") {
      next = bounds.min;
    } else if (key === "End") {
      next = bounds.max;
    } else if (key === "PageUp") {
      next = active + pageStep;
    } else if (key === "PageDown") {
      next = active - pageStep;
    } else if (key === "ArrowUp" || key === "ArrowDown") {
      next = active + (key === "ArrowUp" ? bounds.step : -bounds.step);
    } else if (key === "ArrowLeft" || key === "ArrowRight") {
      const rtl = this.orientation === "horizontal" && this.isRtl;
      const forward = key === "ArrowRight" ? !rtl : rtl;
      next = active + (forward ? bounds.step : -bounds.step);
    }
    if (next === undefined) {
      return;
    }
    event.preventDefault();
    if (!this.isEditable) {
      return;
    }
    this.applyThumbValue(thumb, next);
  };

  private pointerValue(event: PointerEvent): number | undefined {
    const track = this.trackEl;
    if (track === undefined) {
      return undefined;
    }
    const rect = track.getBoundingClientRect();
    const bounds = this.bounds;
    let ratio: number;
    if (this.orientation === "vertical") {
      ratio = rect.height === 0 ? 0 : (rect.bottom - event.clientY) / rect.height;
    } else {
      ratio = rect.width === 0 ? 0 : (event.clientX - rect.left) / rect.width;
      if (getComputedStyle(track).direction === "rtl") {
        ratio = 1 - ratio;
      }
    }
    const clamped = Math.min(1, Math.max(0, ratio));
    return bounds.min + clamped * (bounds.max - bounds.min);
  }

  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (event.button !== 0 || this.form.isDisabled) {
      return;
    }
    const focusTarget = this.startInput;
    if (this.form.isReadOnly) {
      focusTarget?.focus({ preventScroll: true });
      return;
    }
    const raw = this.pointerValue(event);
    if (raw === undefined) {
      return;
    }
    let thumb: SliderThumb = "single";
    if (this.range) {
      const bounds = this.bounds;
      const { start, end } = this.values(bounds);
      const value = clampSliderValue(raw, bounds);
      const toStart = Math.abs(value - start);
      const toEnd = Math.abs(value - end);
      thumb = toStart < toEnd || (toStart === toEnd && value <= start) ? "start" : "end";
    }
    this.activePointer = { id: event.pointerId, thumb };
    this.rootEl?.setPointerCapture(event.pointerId);
    event.preventDefault();
    (thumb === "end" ? this.endInput : this.startInput)?.focus({ preventScroll: true });
    this.applyThumbValue(thumb, raw);
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    const active = this.activePointer;
    if (active?.id !== event.pointerId || !this.isEditable) {
      return;
    }
    const raw = this.pointerValue(event);
    if (raw !== undefined) {
      this.applyThumbValue(active.thumb, raw);
    }
  };

  private readonly handlePointerEnd = (event: PointerEvent): void => {
    if (this.activePointer?.id !== event.pointerId) {
      return;
    }
    this.activePointer = undefined;
    if (this.rootEl?.hasPointerCapture(event.pointerId) === true) {
      this.rootEl.releasePointerCapture(event.pointerId);
    }
  };

  private readonly handleLostPointerCapture = (event: PointerEvent): void => {
    if (this.activePointer?.id === event.pointerId) {
      this.activePointer = undefined;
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
    const startThumb = formatSliderPercent(sliderPercent(start, bounds));
    const endThumb = formatSliderPercent(sliderPercent(this.range ? end : start, bounds));
    const fillFrom = this.range ? startThumb : "0";
    const fillSize = formatSliderPercent(
      Math.max(
        0,
        sliderPercent(this.range ? end : start, bounds) -
          (this.range ? sliderPercent(start, bounds) : 0),
      ),
    );
    const startLabel = this.accessibleLabel === "" ? undefined : this.accessibleLabel;
    const endLabelValue = this.endAccessibleLabel ?? this.accessibleLabel;
    const endLabel = endLabelValue === "" ? undefined : endLabelValue;

    return (
      <Host class={styles.host}>
        <div
          part="root"
          ref={(el) => {
            this.rootEl = el ?? undefined;
          }}
          class={styles.root}
          data-orientation={this.orientation}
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
          onPointerMove={this.handlePointerMove}
          onPointerUp={this.handlePointerEnd}
          onPointerCancel={this.handlePointerEnd}
          onLostPointerCapture={this.handleLostPointerCapture}
        >
          <div
            part="track"
            ref={(el) => {
              this.trackEl = el ?? undefined;
            }}
            class={styles.track}
          >
            <div part="fill" class={styles.fill} />
            <div
              part="thumb"
              class={styles.thumb}
              data-position={startThumb}
              style={clientStyle({ "--slider-thumb-position": `${startThumb}%` })}
            />
            {this.range ? (
              <div
                part="thumb"
                class={styles.thumb}
                data-position={endThumb}
                style={clientStyle({ "--slider-thumb-position": `${endThumb}%` })}
              />
            ) : null}
          </div>
          {this.renderInput(this.range ? "start" : "single", start, startLabel, bounds)}
          {this.range ? this.renderInput("end", end, endLabel, bounds) : null}
        </div>
      </Host>
    );
  }
}
