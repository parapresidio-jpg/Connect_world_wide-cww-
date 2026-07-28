// ==========================================================================
// Supabase Client Configuration
// --------------------------------------------------------------------------
// Fill in your project's URL and anon (public) key below. The anon key is
// safe to expose in client code — access is enforced by Row Level Security
// policies on the database side, which we set up in database/schema.sql.
//
// Never put your `service_role` key in frontend code. That key bypasses RLS
// entirely and belongs only in Supabase Edge Functions / server contexts.
// ==========================================================================

import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://xftvndfmloskjhxkshax.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmdHZuZGZtbG9za2poeGtzaGF4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODUxMTgxNTMsImV4cCI6MjEwMDY5NDE1M30.nXNcqwrduhRoeAaw57HIfomQVmQpxwxLpFHKxRX5dI0';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storage: window.localStorage,
  },
  realtime: {
    params: { eventsPerSecond: 10 },
  },
});
