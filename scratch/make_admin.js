const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase env variables");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function makeAllAdmin() {
  console.log("Setting all users to is_admin = true...");
  const { data, error } = await supabase
    .from('users')
    .update({ is_admin: true })
    .not('id', 'is', null); // match all

  if (error) {
    console.error("Error updating users:", error);
  } else {
    console.log("Successfully updated users:", data);
  }
}

makeAllAdmin();
