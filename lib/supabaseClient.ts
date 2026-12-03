import { createClient } from '@supabase/supabase-js'

export const sb = createClient(
  'https://ftnlnwcuotxtzipbwykp.supabase.co',
  'sb_publishable_p20p1sDwzvHKZtjck8lXow_Ba1xVWWt'
)

export const supabase = sb

export const isConfigured = true
