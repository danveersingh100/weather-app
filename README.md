# Weather Forecast Website

# RENDER LINK
https://weather-app-lllp.onrender.com


## Features
- **Manual location:** search any city by name
- **Automatic location detection:** uses the browser's location (asks for permission); falls back to Mumbai if blocked
- Current weather: temperature, feels like, humidity, wind, rain
- Next 24 hours (hourly) and 7-day forecast
- °C / °F switch, remembers your last city and unit
- Background theme changes with the weather (clear day/night, cloudy, rain, snow, storm, fog)
- Responsive layout for desktop and mobile

## Error handling
- Empty, too short, too long or invalid city names show a message under the search box
- City not found, network down, slow response (10 s timeout) and server errors show clear messages
- Location blocked, unavailable, timed out or not supported by the browser show clear messages
- Loading indicator, buttons disabled while loading, and outdated responses are ignored

## Tech stack
HTML5, CSS3, vanilla JavaScript. No API key needed.
- Weather and city search: [Open-Meteo](https://open-meteo.com/) (forecast and geocoding APIs)
- City name for detected location: [BigDataCloud](https://www.bigdatacloud.com/) reverse geocoding (client API)

## How to run
1. Clone the repo: `git clone https://github.com/danveersingh100/weather-app.git`
2. Open the folder in VS Code
3. Start it with the **Live Server** extension (right click `index.html` → Open with Live Server)

Location detection needs `http://localhost` or `https://`, so it may not work when `index.html` is opened directly as a file. Searching by city works either way.

## Run the tests
Needs Node.js 18 or newer.
```
npm test
```
15 unit tests cover the helper functions in `utils.js` (weather codes, temperature and date formatting, city validation, URL building, hourly data).

## Project structure
```
├── index.html
├── style.css
├── app.js        (UI, API calls, error handling)
├── utils.js      (pure helper functions)
├── tests/
│   └── utils.test.js
├── screenshots/
├── package.json
└── README.md
```

## Manual testing
| Test | Result |
|---|---|
| Page opens with no console errors |PASS |
| Search a valid city (Pune, Mumbai, London) shows weather |PASS |
| Search with empty box shows an error |PASS |
| Search with numbers or symbols shows an error |PASS |
| Search a made-up city shows "No city found" |PASS |
| "Use my location" with permission allowed |PASS |
| "Use my location" with permission blocked shows a message |PASS |
| Turn off internet, search: shows a connection message |PASS |
| °C / °F switch updates all temperatures |PASS |
| Reload: last city and unit are remembered |PASS |
| Layout at 1440px, 768px and 375px widths |PASS |





## Author
Danveer Singh | Intern ID: SMI87170
