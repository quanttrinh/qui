import type {
  Messages,
  ValidationDetails,
  ValidationFlag,
} from "../../../../utilities/internal/messages";

import { findMessages } from "../../../../utilities/internal/messages";
import { hostLocale, validLocale } from "../locale";

const ENGLISH: Messages = {
  increment: "Increment",
  decrement: "Decrement",
  showPassword: "Show password",
  toggleOptions: "Toggle options",
  chooseDate: "Choose date",
  selectOption: "Select an option",
  noOptions: "No options",
  noResults: "No results",
  loading: "Loading…",
  options: (count) => `${count} ${count === 1 ? "option" : "options"}`,
  results: (count) => `${count} ${count === 1 ? "result" : "results"}`,
  invalid: "Invalid value",
};

const FLAGS: readonly ValidationFlag[] = [
  "badInput",
  "valueMissing",
  "typeMismatch",
  "patternMismatch",
  "tooLong",
  "tooShort",
  "rangeUnderflow",
  "rangeOverflow",
  "stepMismatch",
];

type NativeControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

function registered(host: HTMLElement): Messages | undefined {
  return findMessages(validLocale(hostLocale(host)));
}

/** qui's words in the page's language, or in English when the app has not registered it. */
export function messagesOf(host: HTMLElement): Messages {
  return registered(host) ?? ENGLISH;
}

/** The registered message for what is wrong with a native control, or the browser's own. */
export function validationMessage(control: NativeControl, flags: ValidityStateFlags): string {
  const flag = FLAGS.find((name) => flags[name]);
  const message = flag === undefined ? undefined : registered(control)?.[flag];
  if (typeof message !== "function") {
    return message ?? control.validationMessage;
  }
  const limits: Partial<ValidationDetails> = control;
  const { min = "", max = "", step = "", minLength = -1, maxLength = -1 } = limits;
  const { type, value } = control;
  return message({ type, min, max, step, minLength, maxLength, length: value.length });
}
