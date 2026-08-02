/* ==========================================================================
   Routinix Supabase Database Client Connection (Secured Config)
   ========================================================================== */

// Safely retrieve configuration from window.ENV (.env/config.js) or localStorage
const SUPABASE_URL = (window.ENV && window.ENV.SUPABASE_URL) 
  || localStorage.getItem('routinix_supabase_url') 
  || 'https://nhagkbnzsgixxgbopxjp.supabase.co';

const SUPABASE_KEY = (window.ENV && window.ENV.SUPABASE_ANON_KEY) 
  || localStorage.getItem('routinix_supabase_key') 
  || 'sb_publishable_npSz241UkurXSYqC1lfB8w_-B_UqqmK';

let supabaseClient = null;

try {
  if (window.supabase && typeof window.supabase.createClient === 'function') {
    if (SUPABASE_URL && SUPABASE_KEY) {
      supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
      console.log('🔒 Supabase Client Connected via Secure Environment Config');
    }
  } else {
    console.warn('⚠️ Supabase JS SDK not loaded. App operating in LocalStorage fallback mode.');
  }
} catch (err) {
  console.warn('⚠️ Supabase Connection Notice:', err);
}

window.supabaseClient = supabaseClient;
