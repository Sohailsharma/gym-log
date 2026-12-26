# Myocardium

A private, offline training and food log, built as a Progressive Web App. Plain HTML, CSS and JavaScript with no build step, no external scripts, fonts or images, and no network requests other than loading its own files.

## Install on iPhone
1. Open the site in **Safari**.
2. Tap **Share**, then **Add to Home Screen**, then **Add**.
3. Open it from the Home Screen, where it is called Rdium. After the first load it works offline.

## Run locally
```
python3 -m http.server 8000
```
Then open http://localhost:8000. A service worker needs `http://localhost` or HTTPS.

## Where data lives
Everything is stored on the device in IndexedDB (`form-db`), with a localStorage fallback if IndexedDB is unavailable. Nothing is sent anywhere. Clearing Safari website data or deleting the Home Screen app erases it, so use **Settings → Export backup** now and then. Backups are versioned JSON (`format: "form-backup"`, `version: 1`), are validated before restoring, and replace current data only after you confirm.

Data saved by the earlier version of this app (`gymlog-v1` in localStorage) is imported once on first launch. Pounds are converted to kilograms, and the old data is left in place.

## Files
- `index.html`: the app shell
- `css/app.css`: the design system, light and dark
- `js/icons.js`: exercise glyphs
- `js/defaults.js`: app name, exercise library, A/B/C plan, food estimates, default settings
- `js/store.js`: storage, migration, progression and nutrition logic
- `js/ui.js`: screens, sheets, rest timer and charts
- `sw.js`: offline cache. Bump `CACHE` on every deploy.
- `fonts/anton.woff2`: Anton display face (SIL Open Font License, see `fonts/OFL.txt`)

The plate drawing assumes a 20 kg bar with standard kg plates, or a 45 lb bar when units are pounds.

Supplements, spending and settings are stored with the rest of the data on the device and are included in backups. Whey use is read from the food diary. Protein cost is worked out from the amount bought and the food library's raw values. Reference values for beef, pork, chicken thigh and raw salmon come from USDA FoodData Central.

Food values are rough estimates, and calorie and protein targets are editable starting points rather than medical advice.
