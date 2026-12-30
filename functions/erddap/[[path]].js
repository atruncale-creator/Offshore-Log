/* /erddap/…  →  NOAA CoastWatch West Coast node (water temp pictures, and the measured records of NOAA's buoys and shore stations used to fill in past trips). Only gridded data requests in the two forms the app uses, and the one table of station records. */
import {relay, satKeep} from '../_relay.js';
export const onRequest = context => relay(context, {base: 'https://coastwatch.pfeg.noaa.gov/erddap/', path: [].concat(context.params.path || []).join('/'), allow: /^(griddap\/\w+\.(json|dods)|tabledap\/cwwcNDBCMet\.json)$/, keep: satKeep});
