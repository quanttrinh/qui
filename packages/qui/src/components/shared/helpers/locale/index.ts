/** A valid BCP 47 tag, or `undefined` so Intl falls back to the default locale. */
export function validLocale(locale: string | undefined): string | undefined {
  if (locale === undefined || locale.trim() === "") {
    return undefined;
  }
  try {
    return Intl.getCanonicalLocales(locale)[0];
  } catch {
    return undefined;
  }
}

/** The locale a component formats with: its own, the document's, then the browser's. */
export function hostLocale(host: HTMLElement, preferred?: string): string | undefined {
  // Empty `lang` attributes fall through to the next candidate.
  return [
    preferred,
    host.ownerDocument.documentElement.lang,
    typeof navigator === "undefined" ? undefined : navigator.language,
  ].find(Boolean);
}

/** Creates a value once per locale. `Intl` lookups are slow, and every input on a page repeats them. */
export function perLocale<Value extends object | string>(
  values: Map<string, Value>,
  locale: string,
  create: (locale: string) => Value,
): Value {
  const value = values.get(locale) ?? create(locale);
  values.set(locale, value);
  return value;
}
