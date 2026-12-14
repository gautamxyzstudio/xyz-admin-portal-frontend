/**
 * Native Date formatting (toLocaleString / toLocaleDateString /
 * toLocaleTimeString) defaults to India time unless a timeZone is given,
 * so the portal shows the same dates/times wherever it is opened.
 */
const APP_TZ = "Asia/Kolkata";

type LocaleFn = (
  locales?: Intl.LocalesArgument,
  options?: Intl.DateTimeFormatOptions,
) => string;

for (const name of ["toLocaleString", "toLocaleDateString", "toLocaleTimeString"] as const) {
  const original = Date.prototype[name] as LocaleFn;
  Object.defineProperty(Date.prototype, name, {
    configurable: true,
    writable: true,
    value: function (this: Date, locales?: Intl.LocalesArgument, options?: Intl.DateTimeFormatOptions) {
      return original.call(this, locales, { timeZone: APP_TZ, ...options });
    },
  });
}

export {};
