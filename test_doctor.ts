import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!; // use service role to bypass rls for testing constraints, or anon to test rls
const supabase = createClient(supabaseUrl, supabaseKey);

async function testInsert() {
  console.log('Testing insert...');
  
  const { data: family, error: familyError } = await supabase.from('families').select('id').limit(1).single();
  if (!family) throw familyError;
  console.log('Found family:', family.id);
  
  const dbDoctor = {
    family_id: family.id,
    name: "Dr. Test Custom",
    specialization: "general",
    qualification: "MD",
    phone: "1234567890",
    city: "New York"
  };

  const { data, error } = await supabase.from('doctors').insert(dbDoctor).select('*').single();
  console.log('Error:', JSON.stringify(error, null, 2));
  console.log('Data:', data);
}

testInsert().catch(console.error);
