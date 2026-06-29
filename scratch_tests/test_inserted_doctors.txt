import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

async function testRLS() {
  const { data, error } = await supabase.from('family_members').select('family_id').eq('user_id', 'a2a3d4a2-4e32-4c74-ac0f-4cade1402fec').eq('status', 'active').limit(1).single();
  console.log('Result:', error || data);
}

testRLS().catch(console.error);
