import type { MaskitoPreprocessor } from "@maskito/core";

import { maskitoChangeEventPlugin, maskitoTransform } from "@maskito/core";
import { maskitoDate, maskitoWithDateDefaults } from "@maskito/kit";

import type { PickerMask } from "../shared/mixins/picker-input";

import { perLocale } from "../shared/helpers/locale";
import { isRealDate } from "./calendar";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/u;
const DIGITS = /\d+/gu;

const dateDefaults = new Map<string, ReturnType<typeof maskitoWithDateDefaults>>();

/** Maskito's date mask in the locale's order, with ISO dates as the plain value. */
export function createDateMask(locale: string): PickerMask {
  // `step` lets the arrow keys change the part under the caret, like a native date input.
  const { mode, separator } = perLocale(dateDefaults, locale, () =>
    maskitoWithDateDefaults({ locale }),
  );
  const params = { mode, separator, step: 1 };
  const order = mode.split("/");

  const display = (iso: string): string => {
    const [yyyy, mm, dd] = iso.split("-");
    const parts: Record<string, string> = { yyyy, mm, dd };
    return order.map((part) => parts[part]).join(separator);
  };
  const unmask = (masked: string): string => {
    const parts = masked.match(DIGITS) ?? [];
    const iso = ["yyyy", "mm", "dd"].map((part) => parts[order.indexOf(part)]).join("-");
    return ISO_DATE.test(iso) && isRealDate(iso) ? iso : "";
  };

  // Supplied, pasted and autofilled dates arrive as `yyyy-mm-dd`.
  const acceptIso: MaskitoPreprocessor = ({ data, elementState }) => ({
    data: ISO_DATE.test(data) ? display(data) : data,
    elementState: ISO_DATE.test(elementState.value)
      ? { ...elementState, value: display(elementState.value) }
      : elementState,
  });

  const mask = maskitoDate(params);
  const options = {
    ...mask,
    preprocessors: [acceptIso, ...mask.preprocessors],
    // Drops the last step, which turns impossible dates into other ones. They are reported.
    postprocessors: mask.postprocessors.slice(0, -1),
    plugins: [...mask.plugins, maskitoChangeEventPlugin()],
  };

  return {
    locale,
    placeholder: order.join(separator),
    options,
    format: (value) => {
      const masked = maskitoTransform(value, options);
      return { masked, canonical: unmask(masked) };
    },
    unmask,
    submit: unmask,
  };
}
