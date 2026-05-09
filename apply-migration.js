// Script to apply the create_user_profile function migration
// Run this with: node apply-migration.js

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

// You'll need to set these environment variables in .env.local
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY; // You'll need this from your Supabase dashboard

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing environment variables!');
  console.log('Please create a .env.local file with:');
  console.log('VITE_SUPABASE_URL=your_supabase_url');
  console.log('SUPABASE_SERVICE_ROLE_KEY=your_service_role_key');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

const migrationSQL = `
-- Create a database function to handle profile creation during signup
-- This bypasses RLS for the initial profile creation

CREATE OR REPLACE FUNCTION create_user_profile(
  user_email text,
  user_full_name text,
  user_id uuid,
  user_role text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Insert the profile with elevated privileges
  INSERT INTO profiles (id, email, full_name, role)
  VALUES (user_id, user_email, user_full_name, user_role);
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION create_user_profile TO authenticated;
`;

async function applyMigration() {
  try {
    console.log('🚀 Applying migration...');
    
    const { data, error } = await supabase.rpc('exec_sql', {
      sql: migrationSQL
    });
    
    if (error) {
      console.error('❌ Error applying migration:', error);
      
      // Try alternative approach - direct SQL execution
      console.log('🔄 Trying alternative approach...');
      const { error: directError } = await supabase
        .from('_sql')
        .select('*')
        .limit(1);
        
      if (directError) {
        console.log('💡 Please run this SQL manually in your Supabase Dashboard:');
        console.log('---');
        console.log(migrationSQL);
        console.log('---');
        console.log('Go to: https://supabase.com/dashboard -> Your Project -> SQL Editor');
      }
    } else {
      console.log('✅ Migration applied successfully!');
      console.log('🎉 You can now test the signup functionality.');
    }
  } catch (err) {
    console.error('❌ Unexpected error:', err);
    console.log('💡 Please run this SQL manually in your Supabase Dashboard:');
    console.log('---');
    console.log(migrationSQL);
    console.log('---');
    console.log('Go to: https://supabase.com/dashboard -> Your Project -> SQL Editor');
  }
}

applyMigration();
