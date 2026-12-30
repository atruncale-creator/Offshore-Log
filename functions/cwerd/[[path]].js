/* /cwerd/…  →  NOAA CoastWatch central server (chlorophyll and daily water temp pictures). Only gridded data requests in the two forms the app uses. */
import {relay, satKeep} from '../_relay.js';
export const onRequest = context => relay(context, {base: 'https://coastwatch.noaa.gov/erddap/', path: [].concat(context.params.path || []).join('/'), allow: /^griddap\/\w+\.(json|dods)$/, keep: satKeep});
