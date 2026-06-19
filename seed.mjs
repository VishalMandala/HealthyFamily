import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function run() {
  const { data: doctors } = await supabase.from('doctors').select('id, name, latitude, longitude');
  console.log("Existing Doctors:", doctors);
  
  if (!doctors || doctors.length === 0) {
    console.log("No doctors found! Inserting mock doctors...");
    const { data, error } = await supabase.from('doctors').insert([
      {
        name: 'Dr. Sarah Wilson',
        specialization: 'pediatrics',
        city: 'San Francisco',
        state: 'CA',
        latitude: 37.7749,
        longitude: -122.4194,
        rating: 4.8
      },
      {
        name: 'Dr. James Chen',
        specialization: 'cardiology',
        city: 'San Francisco',
        state: 'CA',
        latitude: 37.7833,
        longitude: -122.4167,
        rating: 4.9
      },
      {
        name: 'Dr. Emily Martinez',
        specialization: 'general',
        city: 'San Francisco',
        state: 'CA',
        latitude: 37.7694,
        longitude: -122.4862,
        rating: 4.7
      }
    ]).select();
    console.log("Inserted:", data, error);
  } else {
    // Update existing ones with some coords
    let lat = 37.7749;
    let lng = -122.4194;
    for (const d of doctors) {
      if (!d.latitude) {
        await supabase.from('doctors').update({ latitude: lat, longitude: lng }).eq('id', d.id);
        lat += 0.01;
        lng += 0.01;
      }
    }
    console.log("Updated existing doctors with coordinates");
  }
}

run();
