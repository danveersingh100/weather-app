// Pure helper functions (no DOM, no network) so they can be unit tested with Node.
(function (root) {
  // WMO weather codes used by Open-Meteo -> label, icon and sky theme
  var CODES = {
    0: { label: "Clear sky", icon: "☀️", night: "🌙", sky: "clear" },
    1: { label: "Mainly clear", icon: "🌤️", night: "🌙", sky: "clear" },
    2: { label: "Partly cloudy", icon: "⛅", night: "☁️", sky: "cloudy" },
    3: { label: "Overcast", icon: "☁️", sky: "cloudy" },
    45: { label: "Fog", icon: "🌫️", sky: "fog" },
    48: { label: "Freezing fog", icon: "🌫️", sky: "fog" },
    51: { label: "Light drizzle", icon: "🌦️", sky: "rain" },
    53: { label: "Drizzle", icon: "🌦️", sky: "rain" },
    55: { label: "Heavy drizzle", icon: "🌧️", sky: "rain" },
    56: { label: "Freezing drizzle", icon: "🌧️", sky: "rain" },
    57: { label: "Freezing drizzle", icon: "🌧️", sky: "rain" },
    61: { label: "Light rain", icon: "🌦️", sky: "rain" },
    63: { label: "Rain", icon: "🌧️", sky: "rain" },
    65: { label: "Heavy rain", icon: "🌧️", sky: "rain" },
    66: { label: "Freezing rain", icon: "🌧️", sky: "rain" },
    67: { label: "Freezing rain", icon: "🌧️", sky: "rain" },
    71: { label: "Light snow", icon: "🌨️", sky: "snow" },
    73: { label: "Snow", icon: "🌨️", sky: "snow" },
    75: { label: "Heavy snow", icon: "❄️", sky: "snow" },
    77: { label: "Snow grains", icon: "❄️", sky: "snow" },
    80: { label: "Light showers", icon: "🌦️", sky: "rain" },
    81: { label: "Showers", icon: "🌧️", sky: "rain" },
    82: { label: "Violent showers", icon: "⛈️", sky: "storm" },
    85: { label: "Snow showers", icon: "🌨️", sky: "snow" },
    86: { label: "Heavy snow showers", icon: "🌨️", sky: "snow" },
    95: { label: "Thunderstorm", icon: "⛈️", sky: "storm" },
    96: { label: "Thunderstorm with hail", icon: "⛈️", sky: "storm" },
    99: { label: "Thunderstorm with hail", icon: "⛈️", sky: "storm" }
  };

  function describeWeather(code, isDay) {
    var item = CODES[code];
    if (!item) return { label: "Unknown", icon: "🌡️", sky: "cloudy" };
    var icon = isDay === false && item.night ? item.night : item.icon;
    return { label: item.label, icon: icon, sky: item.sky };
  }

  // Name of the background theme: clear-day, clear-night, cloudy, rain, snow, storm, fog
  function skyFor(code, isDay) {
    var sky = describeWeather(code, isDay).sky;
    if (sky === "clear") return isDay === false ? "clear-night" : "clear-day";
    return sky;
  }

  function formatTemp(value) {
    if (typeof value !== "number" || !isFinite(value)) return "--";
    var rounded = Math.round(value);
    return (rounded === 0 ? 0 : rounded) + "°";
  }

  // "2026-12-21" -> "Mon" (first item is "Today")
  function formatDayLabel(dateStr, index) {
    if (index === 0) return "Today";
    var p = String(dateStr).split("-");
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getDay()];
  }

  // "2026-12-19T14:00" -> "2 PM" (parsed by hand, so no time zone surprises)
  function formatHour(iso) {
    var h = parseInt(String(iso).slice(11, 13), 10);
    if (isNaN(h)) return "--";
    return (h % 12 === 0 ? 12 : h % 12) + " " + (h < 12 ? "AM" : "PM");
  }

  // "2026-12-19T17:30" -> "Sat, 19 Dec · 5:30 PM"
  function formatLocalDateTime(iso) {
    var s = String(iso);
    var d = new Date(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)));
    var h = parseInt(s.slice(11, 13), 10);
    var m = s.slice(14, 16);
    if (isNaN(d.getTime()) || isNaN(h)) return "";
    var days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var date = days[d.getDay()] + ", " + d.getDate() + " " + months[d.getMonth()];
    return date + " · " + (h % 12 === 0 ? 12 : h % 12) + ":" + m + " " + (h < 12 ? "AM" : "PM");
  }

  // Checks the city typed by the user. Returns { valid, value, message }.
  function validateCityName(input) {
    var value = String(input == null ? "" : input).trim().replace(/\s+/g, " ");
    if (value === "") return { valid: false, value: value, message: "Please type a city name." };
    if (value.length < 2) return { valid: false, value: value, message: "City name is too short." };
    if (value.length > 80) return { valid: false, value: value, message: "City name is too long." };
    if (!/^[\p{L}\s.,'-]+$/u.test(value)) {
      return { valid: false, value: value, message: "Use letters only, for example \"Pune\" or \"New York\"." };
    }
    return { valid: true, value: value, message: "" };
  }

  function buildGeocodeUrl(name) {
    return "https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(name) +
      "&count=1&language=en&format=json";
  }

  function buildForecastUrl(lat, lon, unit) {
    var tempUnit = unit === "fahrenheit" ? "fahrenheit" : "celsius";
    return "https://api.open-meteo.com/v1/forecast?latitude=" + encodeURIComponent(lat) +
      "&longitude=" + encodeURIComponent(lon) +
      "&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m" +
      "&hourly=temperature_2m,weather_code,is_day" +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max" +
      "&timezone=auto&forecast_days=7&temperature_unit=" + tempUnit;
  }

  // Returns the next `count` hours starting from the current hour.
  function pickHourly(hourly, currentTime, count) {
    if (!hourly || !Array.isArray(hourly.time) || !currentTime) return [];
    var from = String(currentTime).slice(0, 13) + ":00";
    var start = hourly.time.findIndex(function (t) { return t >= from; });
    if (start === -1) return [];
    var out = [];
    for (var i = start; i < hourly.time.length && out.length < (count || 24); i++) {
      out.push({
        time: hourly.time[i],
        temp: hourly.temperature_2m[i],
        code: hourly.weather_code[i],
        isDay: hourly.is_day ? hourly.is_day[i] === 1 : true
      });
    }
    return out;
  }

  // "Pune, Maharashtra, India" (skips empty parts and repeats)
  function formatLocationName(place) {
    if (!place) return "";
    var parts = [place.name, place.admin1, place.country];
    return parts.filter(function (p, i) { return p && parts.indexOf(p) === i; }).join(", ");
  }

  var api = {
    describeWeather: describeWeather, skyFor: skyFor, formatTemp: formatTemp,
    formatDayLabel: formatDayLabel, formatHour: formatHour, formatLocalDateTime: formatLocalDateTime,
    validateCityName: validateCityName, buildGeocodeUrl: buildGeocodeUrl,
    buildForecastUrl: buildForecastUrl, pickHourly: pickHourly, formatLocationName: formatLocationName
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.WeatherUtils = api;
})(typeof window !== "undefined" ? window : this);
