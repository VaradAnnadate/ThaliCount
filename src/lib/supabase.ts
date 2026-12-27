import 'expo-sqlite/localStorage/install';
import { AppState } from 'react-native';
import { createClient } from '@supabase/supabase-js';

const rawUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
const rawKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? '';

export const isSupabaseConfigured =
  rawUrl.length > 0 &&
  rawKey.length > 0 &&
  !rawUrl.includes('YOUR_PROJECT_REF') &&
  !rawKey.includes('YOUR_KEY_HERE');

const supabaseUrl = rawUrl || 'https://placeholder.supabase.co';
const supabasePublishableKey = rawKey || 'placeholder-key';

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    storage: localStorage,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});

// Start and stop auto refresh as the app moves between foreground and background.
let appStateSubscription: { remove: () => void } | null = null;

if (!appStateSubscription) {
  appStateSubscription = AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}
