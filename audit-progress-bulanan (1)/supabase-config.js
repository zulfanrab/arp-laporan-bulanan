// supabase-config.js
// Initialize Supabase Client using hardcoded credentials exactly as requested

const supabaseUrl = 'https://ikiyuebqjuzfcoivcbki.supabase.co';
const supabaseAnonKey = 'sb_publishable_0ubHIu6k0fzz6iREDtxaEg_t8iVojLn';

const isDemoConfig = false;

if (!window.supabase) {
  console.error('Supabase CDN library was not loaded properly.');
}

// Initialize Supabase Client
const supabase = window.supabase.createClient(supabaseUrl, supabaseAnonKey);

// Attach globally for compatibility across all parts of the app
window.supabase = supabase;
window.isDemoConfig = isDemoConfig;

export { supabase, isDemoConfig };

