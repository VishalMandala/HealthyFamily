import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!; // ANON key
const supabase = createClient(supabaseUrl, supabaseKey);

async function checkTableAnon() {
  const { data, error } = await supabase
    .from('screening_completions')
    .select('*')
    .limit(1);
    
  console.log('Anon Result:', { data, error });
}

checkTableAnon().catch(console.error);
