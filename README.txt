GREENHORN: a saltwater fishing log that works with no service

What this folder is
The files here are the app itself: plain HTML, CSS and JavaScript, with no build step. index.html, app.css, logic.js and app.js are the app; sw.js keeps it on the device for offline use; regions/ holds the marks and shoreline for each stretch of coast, fetched only for the regions a person chooses.

Where the log lives
A log is stored in the browser on the device, under the web address the app was opened from. Nobody else can see it. A different address starts an empty log, so use one address only. Signing in copies trips, entries and spots to the account; photos and recordings travel only in a backup file.

Using it on an iPhone
1. Open the site's address in Safari.
2. Share button > Add to Home Screen. Do this BEFORE logging: the home screen copy keeps its own data.
3. Open it from the home screen once with service and follow the setup steps (region, location, microphone, speech model, account).
4. Try a full practice entry in airplane mode before trusting it offshore.
On the boat, leave the app open with the device plugged in: the track stops if the screen locks.
After every trip: Settings > Make a backup, and keep the file somewhere other than the device.

Hosting
The site is served by Cloudflare as a Worker with static files. wrangler.jsonc says how, .assetsignore lists what is not published, worker/index.js and functions/ pass a few fixed paths through to NOAA and the weather service (/erddap, /cwerd, /ndbc, /wx), _headers sets security headers and 404.html is the "not found" page. Cloudflare runs "npx wrangler deploy" on every push to main.
The paid weather key is a Secret named OPEN_METEO_KEY in the Cloudflare dashboard. It is never written in this repository.
netlify.toml, netlify/ and _routes.json belong to the earlier Netlify and Cloudflare Pages setups. They are kept until the old address is turned off and are not published by Cloudflare.
The old all-in-one data files (wrecks.js, reefs.js, rocks.js, lanes.js, grounds.js, buoys.js, coast.json and the gulf-* files) are no longer read by the app; regions/ replaced them.

Changing the app
Raise the version (V) on line 2 of sw.js with every change, or devices keep the old files. Add any new app file to the FILES list there.
Never put a backup file in this folder. Backups hold private spots, photos and recordings, and this repository is public.

Not for navigation. Weather by Open-Meteo.com (CC BY 4.0). Charts, depths, wrecks, tides, buoys and satellite data from NOAA. Reef and fishing-ground lists from state agencies, named in the app.
