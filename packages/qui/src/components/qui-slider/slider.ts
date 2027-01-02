/** The range a slider's value is clamped and snapped to. */
export interface SliderBounds {
  readonly min: number;
  readonly max: number;
  readonly step: number;
}

/** Normalizes the bounds, swapping reversed limits and treating bad steps as `1`. */
export function sliderBounds(min: number, max: number, step: number): SliderBounds {
  const finiteMin = Number.isFinite(min) ? min : 0;
  const finiteMax = Number.isFinite(max) ? max : finiteMin;
  const low = Math.min(finiteMin, finiteMax);
  const high = Math.max(finiteMin, finiteMax);
  const rate = Number.isFinite(step) && step > 0 ? step : 1;
  return { min: low, max: high, step: rate };
}

/** Clamps a value to the bounds and snaps it to the step. */
export function clampSliderValue(value: number, bounds: SliderBounds): number {
  if (!Number.isFinite(value)) {
    return bounds.min;
  }
  const { min, max, step } = bounds;
  const clamped = Math.min(max, Math.max(min, value));
  const snapped = min + Math.round((clamped - min) / step) * step;
  const limited = Math.min(max, Math.max(min, snapped));
  return Number(limited.toFixed(10));
}

/** A value's position along the range, from `0` to `100`. */
export function sliderPercent(value: number, bounds: SliderBounds): number {
  if (bounds.max <= bounds.min) {
    return 0;
  }
  return ((value - bounds.min) / (bounds.max - bounds.min)) * 100;
}

/** A number without floating-point noise, for attributes and form values. */
export function formatSliderValue(value: number): string {
  return String(Number(value.toFixed(10)));
}

/** A percentage without floating-point noise, for attributes and custom properties. */
export function formatSliderPercent(percent: number): string {
  const clamped = Math.min(100, Math.max(0, percent));
  return String(Number(clamped.toFixed(4)));
}
