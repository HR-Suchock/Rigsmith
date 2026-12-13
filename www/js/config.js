// The GitHub build workflow replaces the placeholder with this repository's raw prices.json URL.
const raw = '__FEED_URL__';
export const FEED_URL = raw.startsWith('__') ? '' : raw;
export const APP_VERSION = "1.1.0";
