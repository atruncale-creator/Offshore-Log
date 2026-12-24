OFFSHORE LOG: getting it on your iPhone

1. Put this folder on any web host with https. The quickest is app.netlify.com/drop: unzip, then drag the folder in.
   Anyone with the address can open an empty copy of the app. Nobody can see your log, which stays on your phone.
2. Open the address in Safari on your iPhone.
3. Share button > Add to Home Screen. Do this BEFORE logging: the home screen copy keeps its own data.
4. Open it from the home screen once with service. That stores the app and chart for offline use.
5. On wifi: More > Get the speech model (about 100 MB, one time). After that, recordings turn into words by themselves, even with no service.
6. Press Start trip, then Talk, and allow location and the microphone. Do this at the dock.
7. Turn on airplane mode and try a full practice entry before you trust it offshore.

On the boat: leave the app open with the phone plugged in. The track stops if the screen locks.
On the boat: words show up a few seconds after you stop talking. Check them on land in Review, where weather and tide also fill in once you have service.
After every trip: More > Make a backup, and keep the file somewhere other than the phone.

Not for navigation. Weather by Open-Meteo.com (CC BY 4.0). Chart outlines from Natural Earth. Detailed chart from NOAA ENC Online.
UPDATING: More > Make a backup first. Then drag this folder onto the SAME Netlify site's Deploys page.
Open the app with service, close it fully, and open it again. Your log stays.

To change the app later, raise the version on line 2 of sw.js so phones pick up the new files.

Map layers: the _redirects file lets the app read NOAA satellite data through Netlify. Keep it at the top of the published folder. On any other host the Water temp layer will not load.
