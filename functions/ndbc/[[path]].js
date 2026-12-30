/* /ndbc/…  →  NOAA's buoy centre. Only the one file of latest readings from every buoy, which NOAA itself refreshes about every ten minutes. */
import {relay} from '../_relay.js';
export const onRequest = context => relay(context, {base: 'https://www.ndbc.noaa.gov/', path: [].concat(context.params.path || []).join('/'), allow: /^data\/latest_obs\/latest_obs\.txt$/, keep: () => ({browser: 300, edge: 300})});
