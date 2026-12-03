import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = 'https://ftnlnwcuotxtzipbwykp.supabase.co';
const anonKey = 'sb_publishable_p20p1sDwzvHKZtjck8lXow_Ba1xVWWt';

export const isConfigured = true;

export const sb: SupabaseClient = createClient(url, anonKey);

export const supabase = sb;

export default sb;
