import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function run() {
  const { data: family } = await supabase.from('families').select('id').limit(1).single();
  if (!family) return console.log('no family');
  
  const { data: profile } = await supabase.from('patient_profiles').select('id').eq('family_id', family.id).limit(1).single();
  
  const dbPayload = {
    family_id: family.id,
    provider_name: 'Test',
    plan_name: 'Plan',
    policy_number: '123',
    type: 'family_floater',
    status: 'active',
    coverage_amount: 500000,
    utilized_amount: 0,
    premium_amount: 10000,
    renewal_date: '2027-06-25'
  };

  const { data: policy, error } = await supabase
    .from('health_insurance_policies')
    .insert(dbPayload)
    .select()
    .single();

  console.log('Policy insert error:', error);
  
  if (policy && profile) {
    const { error: membersError } = await supabase
      .from('insurance_covered_members')
      .insert([{ policy_id: policy.id, profile_id: profile.id }]);
    console.log('Members insert error:', membersError);
  }
}
run();
