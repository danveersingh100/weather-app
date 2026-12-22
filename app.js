// Weather app: search by city or detect location, then show current, hourly and 7-day weather.
// Data: Open-Meteo (no API key needed). City names for GPS: BigDataCloud reverse geocoding.
var U = window.WeatherUtils;

var DEFAULT_PLACE = { lat: 19.076, lon: 72.8777, label: "Mumbai, Maharashtra, India" };
var els = {
  form: document.getElementById("search-form"),
  input: document.getElementById("city-input"),
  inputError: document.getElementById("input-error"),
  locate: document.getElementById("locate-btn"),
  search: document.getElementById("search-btn"),
  status: document.getElementById("status"),
  loading: document.getElementById("loading"),
  result: document.getElementById("result"),
  place: document.getElementById("place"),
  time: document.getElementById("local-time"),
  icon: document.getElementById("cur-icon"),
  temp: document.getElementById("cur-temp"),
  desc: document.getElementById("cur-desc"),
  feels: document.getElementById("cur-feels"),
  humidity: document.getElementById("cur-humidity"),
  wind: document.getElementById("cur-wind"),
  rain: document.getElementById("cur-rain"),
  hourly: document.getElementById("hourly"),
  daily: document.getElementById("daily"),
  units: document.querySelectorAll("[data-unit]")
};

var state = { place: null, unit: "celsius", requestId: 0 };

// ---------- Small UI helpers ----------
function setStatus(message, type) {
  els.status.textContent = message || "";
  els.status.className = "status" + (type ? " " + type : "");
}
function setBusy(busy) {
  els.loading.hidden = !busy;
  els.search.disabled = busy;
  els.locate.disabled = busy;
}
function setInputError(message) {
  els.inputError.textContent = message;
  els.input.classList.toggle("invalid", message !== "");
  els.input.setAttribute("aria-invalid", message !== "" ? "true" : "false");
}
function el(tag, className, text) {
  var node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function readStorage(key) {
  try { return localStorage.getItem(key); } catch (e) { return null; }
}
function writeStorage(key, value) {
  try { localStorage.setItem(key, value); } catch (e) { /* storage can be blocked */ }
}

// ---------- Network ----------
function fetchJson(url) {
  var controller = new AbortController();
  var timer = setTimeout(function () { controller.abort(); }, 10000);
  return fetch(url, { signal: controller.signal })
    .then(function (res) {
      if (!res.ok) throw new Error("The weather service returned an error (" + res.status + "). Please try again.");
      return res.json();
    })
    .catch(function (err) {
      if (err.name === "AbortError") throw new Error("The request took too long. Please try again.");
      if (err.name === "TypeError") throw new Error("Could not reach the weather service. Check your internet connection.");
      throw err;
    })
    .finally(function () { clearTimeout(timer); });
}

function findCity(name) {
  return fetchJson(U.buildGeocodeUrl(name)).then(function (data) {
    if (!data.results || data.results.length === 0) {
      throw new Error("No city found for \"" + name + "\". Check the spelling or try a nearby city.");
    }
    var p = data.results[0];
    return { lat: p.latitude, lon: p.longitude, label: U.formatLocationName(p) };
  });
}

function nameFromCoords(lat, lon) {
  var url = "https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=" + lat +
    "&longitude=" + lon + "&localityLanguage=en";
  return fetchJson(url).then(function (d) {
    var parts = [d.city || d.locality, d.principalSubdivision].filter(Boolean);
    return parts.length ? parts.join(", ") : "Your location";
  }).catch(function () { return "Your location"; });
}

function getPosition() {
  return new Promise(function (resolve, reject) {
    if (!navigator.geolocation) {
      reject(new Error("Your browser does not support location detection."));
      return;
    }
    var done = false;
    var timer = setTimeout(function () {
      if (done) return;
      done = true;
      reject(new Error("Finding your location took too long. Try again or search for a city."));
    }, 12000);
    navigator.geolocation.getCurrentPosition(function (pos) {
      if (done) return;
      done = true; clearTimeout(timer); resolve(pos);
    }, function (err) {
      if (done) return;
      done = true; clearTimeout(timer);
      var messages = {
        1: "Location access was blocked. Allow it in your browser, or search for a city.",
        2: "Your location could not be found. Try searching for a city.",
        3: "Finding your location took too long. Try again or search for a city."
      };
      reject(new Error(messages[err.code] || "Could not detect your location."));
    }, { timeout: 10000, maximumAge: 300000 });
  });
}

// ---------- Rendering ----------
function render(data, label) {
  var c = data.current;
  var isDay = c.is_day === 1;
  var info = U.describeWeather(c.weather_code, isDay);
  document.body.dataset.sky = U.skyFor(c.weather_code, isDay);

  els.place.textContent = label;
  els.time.textContent = U.formatLocalDateTime(c.time);
  els.icon.textContent = info.icon;
  els.icon.setAttribute("aria-label", info.label);
  els.temp.textContent = U.formatTemp(c.temperature_2m);
  els.desc.textContent = info.label;
  els.feels.textContent = U.formatTemp(c.apparent_temperature);
  els.humidity.textContent = c.relative_humidity_2m + "%";
  els.wind.textContent = Math.round(c.wind_speed_10m) + " " + (data.current_units ? data.current_units.wind_speed_10m : "km/h");
  els.rain.textContent = c.precipitation + " " + (data.current_units ? data.current_units.precipitation : "mm");

  els.hourly.replaceChildren();
  U.pickHourly(data.hourly, c.time, 24).forEach(function (h, i) {
    var item = el("li", "hour");
    item.append(el("span", "hour-time", i === 0 ? "Now" : U.formatHour(h.time)));
    var icon = el("span", "hour-icon", U.describeWeather(h.code, h.isDay).icon);
    icon.setAttribute("role", "img");
    icon.setAttribute("aria-label", U.describeWeather(h.code, h.isDay).label);
    item.append(icon, el("span", "hour-temp", U.formatTemp(h.temp)));
    els.hourly.append(item);
  });

  els.daily.replaceChildren();
  var d = data.daily;
  d.time.forEach(function (date, i) {
    var dayInfo = U.describeWeather(d.weather_code[i], true);
    var row = el("li", "day");
    row.append(el("span", "day-name", U.formatDayLabel(date, i)));
    var icon = el("span", "day-icon", dayInfo.icon);
    icon.setAttribute("role", "img");
    icon.setAttribute("aria-label", dayInfo.label);
    var rain = d.precipitation_probability_max ? d.precipitation_probability_max[i] : null;
    row.append(icon, el("span", "day-desc", dayInfo.label),
      el("span", "day-rain", rain == null ? "" : "💧 " + rain + "%"),
      el("span", "day-range", U.formatTemp(d.temperature_2m_max[i]) + " / " + U.formatTemp(d.temperature_2m_min[i])));
    els.daily.append(row);
  });

  els.result.hidden = false;
}

// ---------- Main flow ----------
function loadWeather(place) {
  var id = ++state.requestId; // ignore slow, outdated responses
  setBusy(true);
  setStatus("");
  return fetchJson(U.buildForecastUrl(place.lat, place.lon, state.unit))
    .then(function (data) {
      if (id !== state.requestId) return;
      if (!data.current || !data.daily) throw new Error("The weather data was incomplete. Please try again.");
      state.place = place;
      writeStorage("weather:last", JSON.stringify(place));
      render(data, place.label);
    })
    .catch(function (err) {
      if (id !== state.requestId) return;
      setStatus(err.message, "error");
    })
    .finally(function () {
      if (id === state.requestId) setBusy(false);
    });
}

function handleSearch(event) {
  event.preventDefault();
  var check = U.validateCityName(els.input.value);
  if (!check.valid) { setInputError(check.message); els.input.focus(); return; }
  setInputError("");
  setBusy(true);
  setStatus("");
  findCity(check.value)
    .then(loadWeather)
    .catch(function (err) { setBusy(false); setStatus(err.message, "error"); });
}

function detectLocation(options) {
  setBusy(true);
  setStatus("Detecting your location…");
  return getPosition()
    .then(function (pos) {
      var lat = pos.coords.latitude, lon = pos.coords.longitude;
      return nameFromCoords(lat, lon).then(function (label) {
        return loadWeather({ lat: lat, lon: lon, label: label });
      });
    })
    .catch(function (err) {
      if (options && options.fallback) {
        var notice = err.message + " Showing " + DEFAULT_PLACE.label + " for now.";
        var loading = loadWeather(DEFAULT_PLACE);
        var myId = state.requestId;
        return loading.then(function () {
          // keep the notice only if the user has not searched for something else meanwhile
          if (state.requestId === myId) setStatus(notice, "error");
        });
      }
      setBusy(false);
      setStatus(err.message, "error");
    });
}

function setUnit(unit) {
  state.unit = unit;
  writeStorage("weather:unit", unit);
  els.units.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.unit === unit)); });
}

els.form.addEventListener("submit", handleSearch);
els.input.addEventListener("input", function () { setInputError(""); });
els.locate.addEventListener("click", function () { detectLocation(); });
els.units.forEach(function (b) {
  b.addEventListener("click", function () {
    if (b.dataset.unit === state.unit) return;
    setUnit(b.dataset.unit);
    if (state.place) loadWeather(state.place);
  });
});

// Start: remembered place first, otherwise try to detect the location
(function init() {
  setUnit(readStorage("weather:unit") === "fahrenheit" ? "fahrenheit" : "celsius");
  var saved = null;
  try { saved = JSON.parse(readStorage("weather:last")); } catch (e) { saved = null; }
  if (saved && isFinite(saved.lat) && isFinite(saved.lon) && saved.label) loadWeather(saved);
  else if (location.protocol === "file:") {
    loadWeather(DEFAULT_PLACE).then(function () {
      setStatus("Showing " + DEFAULT_PLACE.label + ". Open with Live Server or a hosted link to use location detection.");
    });
  } else detectLocation({ fallback: true });
})();
