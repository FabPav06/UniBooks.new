import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://amsjwaihvivqtiaehwja.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFtc2p3YWlodml2cXRpYWVod2phIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ1NTgyMDksImV4cCI6MjA5MDEzNDIwOX0.Oeu10ZVGVQcup6ZH1XQKqXH-bSFmHRAZyTMXiWSabuQ';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
