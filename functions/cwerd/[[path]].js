/* /cwerd/…  →  NOAA CoastWatch central server (chlorophyll and daily water temp pictures). Only gridded data requests in the two forms the app uses.
   /cwerd/kept/… is this site's own store of chlorophyll pictures (functions/_chl.js), which the app asks first. */
import {relay, satKeep, ours} from '../_relay.js';
import {bundle} from '../_chl.js';
export const onRequest = context => { const path = [].concat(context.params.path || []).join('/'); return path.startsWith('kept/') ? bundle(context, path, ours) : relay(context, {base: 'https://coastwatch.noaa.gov/erddap/', path, allow: /^griddap\/\w+\.(json|dods)$/, keep: satKeep}); };
