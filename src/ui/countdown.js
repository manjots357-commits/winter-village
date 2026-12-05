import { $ } from './utils.js';
import { now, zonedParts, zonedMidnight, safeZone, zoneName } from './time.js';

/**
 * Countdown to midnight, 25 December, in a configurable timezone.
 * On Christmas Day it shows a greeting; from the 26th it rolls on to
 * next year's Christmas.
 */
export function initCountdown(tzSetting) {
  const tz = safeZone(tzSetting);
  const clock = $('[data-countdown]');
  const merry = $('[data-christmas]');
  const title = $('[data-countdown-title]');
  const note = $('[data-countdown-note]');
  const sr = $('[data-countdown-sr]');
  const units = {
    days: $('[data-unit="days"]', clock),
    hours: $('[data-unit="hours"]', clock),
    minutes: $('[data-unit="minutes"]', clock),
    seconds: $('[data-unit="seconds"]', clock),
  };
  $('[data-tz-label]').textContent = `Counting in ${zoneName(tz)}`;

  let lastMinute = -1;
  let target = 0;

  function tick() {
    const t = now();
    const p = zonedParts(t, tz);
    const isChristmas = p.month === 12 && p.day === 25;
    clock.hidden = isChristmas;
    merry.hidden = !isChristmas;

    if (isChristmas) {
      title.textContent = 'The bells are ringing';
      const next = zonedMidnight(p.year + 1, 12, 25, tz);
      note.textContent = `The countdown to Christmas ${p.year + 1} starts tomorrow — ${Math.ceil((next - t) / 86400000)} days to go.`;
      return;
    }

    const year = p.month === 12 && p.day > 25 ? p.year + 1 : p.year;
    target = zonedMidnight(year, 12, 25, tz);
    let diff = Math.max(0, Math.floor((target - t) / 1000));
    const d = Math.floor(diff / 86400); diff -= d * 86400;
    const h = Math.floor(diff / 3600); diff -= h * 3600;
    const m = Math.floor(diff / 60);
    const s = diff - m * 60;
    units.days.textContent = String(d).padStart(2, '0');
    units.hours.textContent = String(h).padStart(2, '0');
    units.minutes.textContent = String(m).padStart(2, '0');
    units.seconds.textContent = String(s).padStart(2, '0');
    title.textContent = `Until the bells ring for Christmas ${year}`;

    if (m !== lastMinute) {
      lastMinute = m;
      sr.textContent = `${d} days, ${h} hours and ${m} minutes until Christmas.`;
      const local = new Date(target).toLocaleString(undefined, { weekday: 'long', hour: 'numeric', minute: '2-digit', day: 'numeric', month: 'long' });
      note.textContent = `Christmas begins at midnight in ${tz.replace('_', ' ')} — that’s ${local} where you are.`;
    }
  }

  tick();
  // Align to the next whole second for a steady tick
  setTimeout(() => { tick(); setInterval(tick, 1000); }, 1000 - (now() % 1000));
}
