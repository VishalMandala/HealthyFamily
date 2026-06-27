const webpush = require('web-push');

console.log('Generating VAPID Keys...');
const vapidKeys = webpush.generateVAPIDKeys();

console.log('\n--- Add these to your .env.local ---');
console.log(`NEXT_PUBLIC_VAPID_PUBLIC_KEY=${vapidKeys.publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${vapidKeys.privateKey}`);
console.log('------------------------------------\n');
console.log('NOTE: Also add VAPID_PRIVATE_KEY to your Supabase environment variables if using edge functions (not needed for Next.js Server Actions).');
