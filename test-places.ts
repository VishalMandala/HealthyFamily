import { searchGooglePlaces } from './src/app/actions/places';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

async function test() {
  const res = await searchGooglePlaces('Clinics');
  console.log(res);
}
test();
