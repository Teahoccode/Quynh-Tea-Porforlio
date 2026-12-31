/*
 * Address of the Supabase project that keeps the private space online.
 * Both values are meant to be public (Supabase > Project Settings > API Keys > "publishable" key).
 * Never put a "secret" or "service_role" key here. While these are empty, the space lives in this browser only.
 */
export const onlineSpace = {
  url: process.env.REACT_APP_SPACE_URL || 'https://giiglsgshffzpzosjhvu.supabase.co',
  key: process.env.REACT_APP_SPACE_KEY || 'sb_publishable_2CWZOjvVHkRYY2J62FdWtA_jdJUcIqG',
};
