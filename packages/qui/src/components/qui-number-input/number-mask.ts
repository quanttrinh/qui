import type { MaskitoNumberParams } from "@maskito/kit";

import { maskitoChangeEventPlugin, maskitoTransform } from "@maskito/core";
import { maskitoNumber, maskitoParseNumber, maskitoStringifyNumber } from "@maskito/kit";

import type { InputMask } from "../shared/mixins/masked-input";

export interface NumberMaskOptions {
  readonly allowNegative: boolean;
  readonly decimal: boolean;
  /** BCP 47 locale for the decimal and grouping separators. */
  readonly locale?: string;
}

export interface NumberConstraints {
  min?: number;
  max?: number;
  step?: number;
}

export interface NumberValidation {
  flags: ValidityStateFlags;
  message?: string;
}

export interface NumberValidationOptions {
  /** Treat incomplete values such as "-" as valid while editing. */
  readonly allowPartial?: boolean;
}

/** A valid BCP 47 tag, or `undefined` so Intl falls back to the default locale. */
function validLocale(locale: string | undefined): string | undefined {
  if (locale === undefined || locale.trim() === "") {
    return undefined;
  }
  try {
    return Intl.getCanonicalLocales(locale)[0];
  } catch {
    return undefined;
  }
}

/**
 * Maskito number parameters: locale separators and grouping, ASCII minus, and
 * no fraction digits for integer inputs. Bounds are validated, not clamped.
 */
export function numberParams({
  allowNegative,
  decimal,
  locale,
}: NumberMaskOptions): MaskitoNumberParams {
  return {
    locale: validLocale(locale),
    minusSign: "-",
    min: allowNegative ? Number.NEGATIVE_INFINITY : 0,
    maximumFractionDigits: decimal ? Number.POSITIVE_INFINITY : 0,
  };
}

/** Maskito's number mask plus the native `change` event plugin. */
export function createNumberMask(params: MaskitoNumberParams): InputMask {
  const mask = maskitoNumber(params);
  const options = { ...mask, plugins: [...(mask.plugins ?? []), maskitoChangeEventPlugin()] };
  const unmask = (masked: string): string => plainNumber(masked, params);
  return {
    options,
    format: (value) => {
      // Supplied numbers are plain (`1234.5`); show them grouped.
      const plain = Number(value);
      const masked =
        value.trim() !== "" && Number.isFinite(plain)
          ? formatNumber(plain, params)
          : maskitoTransform(value, options);
      return { masked, canonical: unmask(masked) };
    },
    unmask,
    submit: unmask,
  };
}

/** Parses a masked value; `NaN` for empty or incomplete input. */
export function parseNumber(value: string, params: MaskitoNumberParams): number {
  return maskitoParseNumber(value, params);
}

/** Formats a number for display in the mask, without floating-point noise. */
export function formatNumber(value: number, params: MaskitoNumberParams): string {
  return Number.isFinite(value) ? maskitoStringifyNumber(Number(value.toFixed(10)), params) : "";
}

/** The plain value (`1234.5`) behind a masked one, or `""` when incomplete. */
export function plainNumber(value: string, params: MaskitoNumberParams): string {
  const parsed = parseNumber(value, params);
  return Number.isNaN(parsed) ? "" : String(parsed);
}

function stepMismatchMessage(parsed: number, constraints: NumberConstraints): string | undefined {
  const { step } = constraints;
  if (step === undefined || step <= 0) {
    return undefined;
  }
  const base = constraints.min ?? 0;
  const steps = (parsed - base) / step;
  if (Math.abs(steps - Math.round(steps)) <= 1e-9) {
    return undefined;
  }
  return base === 0
    ? `Value must be a multiple of ${String(step)}.`
    : `Value must be ${String(base)} plus a multiple of ${String(step)}.`;
}

/** Validates a numeric mask value against the same bounds used by the stepper. */
export function numberValidity(
  value: string,
  constraints: NumberConstraints,
  params: MaskitoNumberParams,
  options: NumberValidationOptions = {},
): NumberValidation {
  const parsed = parseNumber(value, params);
  if (Number.isNaN(parsed)) {
    return value === "" || options.allowPartial === true
      ? { flags: {} }
      : { flags: { badInput: true }, message: "Please enter a valid number." };
  }

  const { max, min } = constraints;
  const flags: ValidityStateFlags = {};
  let message = stepMismatchMessage(parsed, constraints);
  if (message !== undefined) {
    flags.stepMismatch = true;
  }
  if (max !== undefined && parsed > max) {
    flags.rangeOverflow = true;
    message = `Value must be less than or equal to ${String(max)}.`;
  }
  if (min !== undefined && parsed < min) {
    flags.rangeUnderflow = true;
    message = `Value must be greater than or equal to ${String(min)}.`;
  }
  return { flags, message };
}

export interface StepAvailability {
  readonly canIncrement: boolean;
  readonly canDecrement: boolean;
}

/** Resolves both step directions with a single parse. */
export function stepAvailability(
  value: string,
  constraints: Pick<NumberConstraints, "min" | "max">,
  params: MaskitoNumberParams,
): StepAvailability {
  const parsed = parseNumber(value, params);
  if (Number.isNaN(parsed)) {
    return { canIncrement: true, canDecrement: true };
  }

  return {
    canIncrement: constraints.max === undefined || parsed < constraints.max,
    canDecrement: constraints.min === undefined || parsed > constraints.min,
  };
}

/** Snaps a numeric value one step in the requested direction. */
export function stepNumber(
  current: number,
  direction: 1 | -1,
  constraints: NumberConstraints,
): number {
  const { step } = constraints;
  let next = current + direction;
  if (step !== undefined && step > 0) {
    const base = constraints.min ?? 0;
    const steps = (current - base) / step;
    const nextSteps = direction > 0 ? Math.floor(steps) + 1 : Math.ceil(steps) - 1;
    next = base + nextSteps * step;
  }
  if (constraints.min !== undefined) {
    next = Math.max(constraints.min, next);
  }
  if (constraints.max !== undefined) {
    next = Math.min(constraints.max, next);
  }
  return Number(next.toFixed(10));
}
