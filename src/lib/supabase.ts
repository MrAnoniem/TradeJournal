// De gedeelde Supabase-client voor Auth, database en Storage.

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Supabase environment variables ontbreken')
}

export const supabase = createClient(supabaseUrl, supabaseKey)
