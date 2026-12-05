/**
 * Timezone helpers for the countdown and advent calendar.
 * Add `?now=2026-12-25T09:00:00Z` to the URL to preview any moment.
 */
const override = (() => {
  const v = new URLSearchParams(location.search).get('now');
  const t = v ? Date.parse(v) : NaN;
  return Number.isNaN(t) ? 0 : t - Date.now();
})();

export const now = () => Date.now() + override;

const fmtCache = new Map();
function formatter(tz) {
  if (!fmtCache.has(tz)) {
    fmtCache.set(tz, new Intl.DateTimeFormat('en-US', {
      timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    }));
  }
  return fmtCache.get(tz);
}

/** Wall-clock parts of `ms` in timezone `tz`. */
export function zonedParts(ms, tz) {
  const o = {};
  for (const p of formatter(tz).formatToParts(new Date(ms))) o[p.type] = p.value;
  return { year: +o.year, month: +o.month, day: +o.day, hour: +o.hour % 24, minute: +o.minute, second: +o.second };
}

function offsetAt(ms, tz) {
  const p = zonedParts(ms, tz);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000;
}

/** UTC milliseconds for midnight at the start of y-m-d in timezone `tz`. */
export function zonedMidnight(year, month, day, tz) {
  const guess = Date.UTC(year, month - 1, day);
  let t = guess - offsetAt(guess, tz);
  const second = offsetAt(t, tz);
  if (guess - second !== t) t = guess - second;
  return t;
}

/** Validates an IANA zone name; falls back to Asia/Kolkata. */
export function safeZone(tz) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return tz;
  } catch {
    console.warn(`Unknown timezone "${tz}", using Asia/Kolkata.`);
    return 'Asia/Kolkata';
  }
}

export function zoneName(tz) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'long' }).formatToParts(new Date(now()));
    return parts.find((p) => p.type === 'timeZoneName')?.value || tz;
  } catch {
    return tz;
  }
}

/** 'YYYY-MM-DDTHH:MM' wall-clock time in `tz` → UTC milliseconds. */
export function zonedTime(local, tz) {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(local || '');
  if (!m) return NaN;
  const midnight = zonedMidnight(+m[1], +m[2], +m[3], tz);
  return midnight + ((+m[4] || 0) * 60 + (+m[5] || 0)) * 60000;
}

export function formatInZone(ms, tz, opts = {}) {
  return new Intl.DateTimeFormat('en-GB', { timeZone: tz, day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', hour12: true, ...opts }).format(new Date(ms));
}
