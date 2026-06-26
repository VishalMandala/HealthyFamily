import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as jwt from 'jsonwebtoken';

dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
const supabaseAnon = createClient(supabaseUrl, supabaseAnonKey);

async function testRLS() {
  console.log('Fetching a valid user...');
  const { data: users, error: usersError } = await supabaseAdmin.auth.admin.listUsers();
  if (usersError || !users.users.length) throw new Error('No users found');
  const user = users.users[0];
  console.log('Using user:', user.email, user.id);

  console.log('Fetching family for user...');
  const { data: familyMember } = await supabaseAdmin
    .from('family_members')
    .select('family_id')
    .eq('user_id', user.id)
    .single();

  if (!familyMember) throw new Error('No family found');
  console.log('Family ID:', familyMember.family_id);

  // Generate a JWT for the user
  const payload = {
    aud: 'authenticated',
    exp: Math.floor(Date.now() / 1000) + 3600,
    sub: user.id,
    email: user.email,
    app_metadata: { provider: 'email', providers: ['email'] },
    user_metadata: {},
    role: 'authenticated'
  };
  // We cannot easily sign a JWT without the JWT secret.
  // We can use supabase.auth.signInWithPassword or generate a magic link.
  
  // Alternatively, we can just use the service role client and impersonate the user?
  // Supabase js client doesn't support impersonation out of the box without JWT.
  console.log('Done.');
}

testRLS().catch(console.error);
