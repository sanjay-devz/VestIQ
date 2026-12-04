// Default static runtime config placeholder (overwritten during Vercel build by scripts/build-config.mjs).
// Locally, /api/config from backend/server.py supplies Supabase env vars when configured.
window.__VESTIQ_ENV__ = {
  supabaseUrl: '',
  supabasePublishableKey: ''
};
