/** The words qui adds by itself. */
interface Labels {
  /** The button that adds a step to a number. */
  readonly increment: string;
  /** The button that removes a step from a number. */
  readonly decrement: string;
  /** The button that shows a password. Screen readers add whether it is pressed. */
  readonly showPassword: string;
  /** The button that opens and closes the list of a combobox. */
  readonly toggleOptions: string;
  /** The calendar and its button. */
  readonly chooseDate: string;
  /** A select without a value. */
  readonly selectOption: string;
  /** A select without options. */
  readonly noOptions: string;
  /** A combobox without matches. */
  readonly noResults: string;
  /** A combobox that is loading its options. */
  readonly loading: string;
  /** Screen readers hear this when a select opens. */
  readonly options: (count: number) => string;
  /** Screen readers hear this when the matches of a combobox change. */
  readonly results: (count: number) => string;
  /** A control marked `invalid` whose field has no error text. */
  readonly invalid: string;
}

/** What a message can mention. Limits are text, as on a native control, and empty when not set. */
export interface ValidationDetails {
  /** The native type, such as `text`, `number`, `date`, `checkbox`, `radio` or `select-one`. */
  readonly type: string;
  readonly min: string;
  readonly max: string;
  readonly step: string;
  /** -1 when not set. */
  readonly minLength: number;
  /** -1 when not set. */
  readonly maxLength: number;
  /** The number of characters in the control. */
  readonly length: number;
}

export type ValidationFlag = Exclude<keyof ValidityState, "customError" | "valid">;

type ValidationMessages = {
  readonly [Flag in ValidationFlag]?: string | ((details: ValidationDetails) => string);
};

/** The words for one language. The browser words every validation message that is left out. */
export interface Messages extends Labels, ValidationMessages {}

/** A global, because the browser, server and `messages` bundles each have a copy of this module. */
const REGISTRY = "@quanttrinh/qui/messages";

function registry(): Map<string, Messages> | undefined {
  const value: unknown = Reflect.get(globalThis, REGISTRY);
  return value instanceof Map ? value : undefined;
}

export function setMessages(locale: string, messages: Messages): void {
  const languages = registry() ?? new Map<string, Messages>();
  languages.set(new Intl.Locale(locale).toString(), messages);
  Reflect.set(globalThis, REGISTRY, languages);
}

/** Stencil's server gives components the window of each page as `globalThis`. */
export function shareMessages(window: object | null): void {
  const languages = registry();
  if (window !== null && languages !== undefined) {
    Reflect.set(window, REGISTRY, languages);
  }
}

/** The words for a locale, or for its language: `fr-CA` also finds `fr`. */
export function findMessages(locale: string | undefined): Messages | undefined {
  const languages = registry();
  if (languages === undefined || locale === undefined) {
    return undefined;
  }
  for (let tag = locale; tag !== ""; tag = tag.slice(0, Math.max(tag.lastIndexOf("-"), 0))) {
    const messages = languages.get(tag);
    if (messages !== undefined) {
      return messages;
    }
  }
  return undefined;
}
