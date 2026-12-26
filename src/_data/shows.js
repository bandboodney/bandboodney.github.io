const fs = require("node:fs");
const path = require("node:path");

const LOCALES = { ru: "ru-RU", en: "en-US", de: "de-DE", uk: "uk-UA" };
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function localized(dateStr, opts) {
  const d = new Date(dateStr + "T00:00:00Z");
  const out = {};
  for (const [code, loc] of Object.entries(LOCALES)) {
    out[code] = new Intl.DateTimeFormat(loc, { ...opts, timeZone: "UTC" }).format(d);
  }
  return out;
}

// Europe/Berlin UTC offset for a given date, as "+02:00" / "+01:00" (DST-aware).
function berlinOffset(dateStr) {
  const d = new Date(dateStr + "T12:00:00Z");
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Berlin",
    timeZoneName: "longOffset",
  }).formatToParts(d);
  const tz = (parts.find((p) => p.type === "timeZoneName") || {}).value || "GMT+00:00";
  return tz.replace("GMT", "") || "+00:00";
}

// Combine a YYYY-MM-DD date and HH:MM local time into a TZ-qualified ISO string.
// Returns undefined (not null) when the time is unset, so the JSON-LD `dump`
// drops the key entirely, e.g. no "doorTime" for an event without `doorsOpen`.
function localDateTime(dateStr, hhmm) {
  if (!hhmm) return undefined;
  return `${dateStr}T${hhmm}:00${berlinOffset(dateStr)}`;
}

function localizedMonthYear(dateStr) {
  const d = new Date(dateStr + "T00:00:00Z");
  const year = dateStr.slice(0, 4);
  const out = {};
  for (const [code, loc] of Object.entries(LOCALES)) {
    const month = new Intl.DateTimeFormat(loc, { month: "long", timeZone: "UTC" }).format(d);
    out[code] = `${month} ${year}`;
  }
  return out;
}

module.exports = function () {
  const dir = path.join(__dirname, "events");
  const today = new Date().toISOString().slice(0, 10);

  const events = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => {
      let raw;
      try {
        raw = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
      } catch (err) {
        throw new Error(`shows.js: failed to parse ${f}: ${err.message}`);
      }
      if (!ISO_DATE.test(raw.date || "")) {
        throw new Error(`shows.js: event in ${f} is missing a valid YYYY-MM-DD "date"`);
      }
      return {
        ...raw,
        status: raw.date < today ? "past" : "upcoming",
        year: Number(raw.date.slice(0, 4)),
        dayMonth: localized(raw.date, { day: "numeric", month: "long" }),
        monthYear: localizedMonthYear(raw.date),
        startDateISO: localDateTime(raw.date, raw.startTime),
        doorDateISO: localDateTime(raw.date, raw.doorsOpen),
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date));

  const past = events
    .filter((e) => e.date < today)
    .sort((a, b) => b.date.localeCompare(a.date));
  const upcoming = events.filter((e) => e.date >= today)[0] || null;

  return {
    all: events,
    past,
    upcoming,
    lastPast: past[0] || null,
    currentYear: Number(today.slice(0, 4)),
  };
};
