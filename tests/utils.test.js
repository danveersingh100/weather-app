// Run with: npm test   (uses Node's built-in test runner, Node 18+)
const test = require("node:test");
const assert = require("node:assert");
const U = require("../utils.js");

test("describeWeather maps known codes", () => {
  assert.strictEqual(U.describeWeather(0, true).label, "Clear sky");
  assert.strictEqual(U.describeWeather(63, true).label, "Rain");
  assert.strictEqual(U.describeWeather(95, true).sky, "storm");
});
test("describeWeather uses a night icon when it is night", () => {
  assert.strictEqual(U.describeWeather(0, true).icon, "☀️");
  assert.strictEqual(U.describeWeather(0, false).icon, "🌙");
});
test("describeWeather handles unknown codes", () => {
  assert.strictEqual(U.describeWeather(12345, true).label, "Unknown");
  assert.strictEqual(U.describeWeather(undefined, true).label, "Unknown");
});
test("skyFor picks the right theme", () => {
  assert.strictEqual(U.skyFor(0, true), "clear-day");
  assert.strictEqual(U.skyFor(0, false), "clear-night");
  assert.strictEqual(U.skyFor(65, true), "rain");
  assert.strictEqual(U.skyFor(75, true), "snow");
});
test("formatTemp rounds and handles bad input", () => {
  assert.strictEqual(U.formatTemp(28.6), "29°");
  assert.strictEqual(U.formatTemp(-0.4), "0°");
  assert.strictEqual(U.formatTemp(-3.2), "-3°");
  assert.strictEqual(U.formatTemp(undefined), "--");
  assert.strictEqual(U.formatTemp(NaN), "--");
});
test("formatDayLabel", () => {
  assert.strictEqual(U.formatDayLabel("2026-12-19", 0), "Today");
  assert.strictEqual(U.formatDayLabel("2026-12-21", 2), "Mon");
});
test("formatHour", () => {
  assert.strictEqual(U.formatHour("2026-12-19T00:00"), "12 AM");
  assert.strictEqual(U.formatHour("2026-12-19T09:00"), "9 AM");
  assert.strictEqual(U.formatHour("2026-12-19T12:00"), "12 PM");
  assert.strictEqual(U.formatHour("2026-12-19T17:00"), "5 PM");
  assert.strictEqual(U.formatHour("bad"), "--");
});
test("formatLocalDateTime", () => {
  assert.strictEqual(U.formatLocalDateTime("2026-12-19T17:30"), "Sat, 19 Dec · 5:30 PM");
  assert.strictEqual(U.formatLocalDateTime("nonsense"), "");
});
test("validateCityName accepts normal names", () => {
  assert.deepStrictEqual(U.validateCityName("  New   York "), { valid: true, value: "New York", message: "" });
  assert.strictEqual(U.validateCityName("São Paulo").valid, true);
  assert.strictEqual(U.validateCityName("Kalyan").valid, true);
});
test("validateCityName rejects bad input", () => {
  assert.strictEqual(U.validateCityName("").valid, false);
  assert.strictEqual(U.validateCityName("   ").valid, false);
  assert.strictEqual(U.validateCityName("a").valid, false);
  assert.strictEqual(U.validateCityName("12345").valid, false);
  assert.strictEqual(U.validateCityName("<script>").valid, false);
  assert.strictEqual(U.validateCityName("x".repeat(81)).valid, false);
  assert.strictEqual(U.validateCityName(null).valid, false);
});
test("buildGeocodeUrl encodes the name", () => {
  const url = U.buildGeocodeUrl("New York");
  assert.ok(url.includes("name=New%20York"));
  assert.ok(url.startsWith("https://geocoding-api.open-meteo.com/"));
});
test("buildForecastUrl sets coordinates and unit", () => {
  const c = U.buildForecastUrl(19.07, 72.87, "celsius");
  const f = U.buildForecastUrl(19.07, 72.87, "fahrenheit");
  assert.ok(c.includes("latitude=19.07") && c.includes("longitude=72.87"));
  assert.ok(c.includes("temperature_unit=celsius"));
  assert.ok(f.includes("temperature_unit=fahrenheit"));
  assert.ok(U.buildForecastUrl(1, 2, "weird").includes("temperature_unit=celsius"));
});
test("pickHourly starts at the current hour", () => {
  const hourly = {
    time: ["2026-12-19T09:00", "2026-12-19T10:00", "2026-12-19T11:00", "2026-12-19T12:00"],
    temperature_2m: [20, 21, 22, 23], weather_code: [0, 1, 2, 3], is_day: [1, 1, 1, 1]
  };
  const out = U.pickHourly(hourly, "2026-12-19T10:35", 2);
  assert.strictEqual(out.length, 2);
  assert.strictEqual(out[0].temp, 21);
  assert.strictEqual(out[1].code, 2);
});
test("pickHourly handles missing data", () => {
  assert.deepStrictEqual(U.pickHourly(null, "2026-12-19T10:00", 5), []);
  assert.deepStrictEqual(U.pickHourly({ time: [] }, "2026-12-19T10:00", 5), []);
});
test("formatLocationName skips empty and repeated parts", () => {
  assert.strictEqual(U.formatLocationName({ name: "Pune", admin1: "Maharashtra", country: "India" }), "Pune, Maharashtra, India");
  assert.strictEqual(U.formatLocationName({ name: "Delhi", admin1: "Delhi", country: "India" }), "Delhi, India");
  assert.strictEqual(U.formatLocationName(null), "");
});
