/*
 * Runtime configuration for Skyboard: the Worker URL (empty until the Worker is deployed), the
 * public site origin and the refresh interval used to label a snapshot as stale.
 */
export const API_URL = ((import.meta.env.VITE_API_URL as string | undefined) ?? '').replace(
  /\/+$/,
  '',
);
export const SITE_URL = 'https://skyboard.dawidolko.pl';
export const REFRESH_HOURS = 3;
export const STALE_FACTOR = 3;
