/**
 * App-wide dayjs that always works in India time (Asia/Kolkata).
 *
 * vite.config.ts aliases every `import dayjs from "dayjs"` (app code and
 * libraries like MUI pickers) to this file, so plain `dayjs()` / `dayjs(x)`
 * behave the same for a viewer in Canada as for one in India.
 *
 * - dayjs()                      -> now, in IST
 * - dayjs("2026-12-14")          -> that calendar day in IST
 * - dayjs("2026-12-14 10:30")    -> 10:30 IST (naive strings are IST wall time)
 * - dayjs("...Z"), Date, number  -> same instant, shown in IST
 * - dayjs(str, format, ...)      -> unchanged (custom parsing), passed through
 */
import realDayjs from "dayjs/dayjs.min.js";
import utc from "dayjs/plugin/utc.js";
import timezone from "dayjs/plugin/timezone.js";

export const APP_TZ = "Asia/Kolkata";

realDayjs.extend(utc);
realDayjs.extend(timezone);
realDayjs.tz.setDefault(APP_TZ);

const NAIVE_DATE_TIME = /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?)?$/;

function dayjs(...args) {
  const input = args[0];

  // custom format / locale / strict parsing: leave untouched
  if (args.length > 1) return realDayjs(...args);
  if (realDayjs.isDayjs(input)) return input.clone();
  if (input === null) return realDayjs(input);

  if (typeof input === "string" && NAIVE_DATE_TIME.test(input.trim())) {
    const d = realDayjs.tz(input.trim(), APP_TZ);
    if (d.isValid()) return d;
  }

  const d = realDayjs(input);
  return d.isValid() ? d.tz(APP_TZ) : d;
}

function syncStatics() {
  for (const key of Object.keys(realDayjs)) {
    if (key !== "extend" && key !== "unix") dayjs[key] = realDayjs[key];
  }
}

dayjs.extend = (plugin, option) => {
  realDayjs.extend(plugin, option);
  syncStatics();
  return dayjs;
};
dayjs.unix = (t) => realDayjs.unix(t).tz(APP_TZ);
syncStatics();

export default dayjs;

// Some code imports `{ Dayjs }` as a value (e.g. for instanceof checks); keep that working.
export const Dayjs = realDayjs().constructor;
