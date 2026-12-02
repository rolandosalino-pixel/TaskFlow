// ============================================
// TaskFlow - supabaseClient.js
// This file connects our website to Supabase.
// ============================================

// The address of your Supabase project
const SUPABASE_URL = "https://cuuiiluirnqslhgfrdlo.supabase.co";

// The PUBLIC publishable key (safe to use in frontend code).
// NEVER put a secret key or service_role key here.
const SUPABASE_KEY = "sb_publishable__bCnmhq7CmWJOSogmzeA3Q_TBAhSLqF";

// The Supabase library (loaded in index.html) gives us a global
// object called "supabase". We use it to create our connection.
// We name our connection "supabaseClient" so the names do not clash.
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);