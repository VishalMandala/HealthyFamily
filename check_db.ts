import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function run() {
  const { data, error } = await supabase.from('health_insurance_policies').select('id').limit(1);
  if (error) {
    console.error('Error checking health_insurance_policies:', error);
  } else {
    console.log('health_insurance_policies exists!');
  }

  const { data: data2, error: error2 } = await supabase.from('insurance_covered_members').select('id').limit(1);
  if (error2) {
    console.error('Error checking insurance_covered_members:', error2);
  } else {
    console.log('insurance_covered_members exists!');
  }
}
run();
