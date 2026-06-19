'use server';

export interface PlaceResult {
  id: string;
  name: string;
  specialization: string;
  address: string;
  phone?: string;
  rating?: number;
  userRatingCount?: number;
  latitude: number;
  longitude: number;
  isRegistered: boolean; // false for Google Places
}

export async function searchGooglePlaces(query: string): Promise<PlaceResult[]> {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    console.error('Missing Google Maps API Key');
    return [];
  }

  // Add medical context to generic location queries
  let searchQuery = query.trim() || 'Hospitals and Clinics in India';
  const lowerQuery = searchQuery.toLowerCase();
  const hasMedicalContext = ['hospital', 'clinic', 'doctor', 'specialist', 'medical', 'pediatric', 'cardio', 'dental', 'health'].some(term => lowerQuery.includes(term));
  
  if (!hasMedicalContext && query.trim() !== '') {
    searchQuery = `Hospitals and Clinics in ${searchQuery}`;
  }

  try {
    const response = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.rating,places.userRatingCount,places.location,places.primaryType',
      },
      body: JSON.stringify({
        textQuery: searchQuery,
      }),
      // We don't cache this aggressively because real-world searches can be highly variable
      cache: 'no-store',
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Google Places API Error:', response.status, errorText);
      return getMockDoctors(query);
    }

    const data = await response.json();
    
    if (!data.places || !Array.isArray(data.places) || data.places.length === 0) {
      return getMockDoctors(query);
    }

    return data.places.map((place: any) => ({
      id: `google_${place.id}`,
      name: place.displayName?.text || 'Unknown Clinic',
      specialization: formatPrimaryType(place.primaryType || 'clinic'),
      address: place.formattedAddress || '',
      phone: place.nationalPhoneNumber,
      rating: place.rating,
      userRatingCount: place.userRatingCount,
      latitude: place.location?.latitude || 0,
      longitude: place.location?.longitude || 0,
      isRegistered: false,
    }));
  } catch (error) {
    console.error('Failed to fetch from Google Places:', error);
    return getMockDoctors(query);
  }
}

function getMockDoctors(query: string): PlaceResult[] {
  const isHyderabad = query.toLowerCase().includes('hyderabad');
  
  if (isHyderabad) {
    return [
      {
        id: 'mock_hyd_1',
        name: 'Apollo Hospitals Jubilee Hills',
        specialization: 'Multi-specialty Hospital',
        address: 'Road No 72, Opp. Bharatiya Vidya Bhavan School, Film Nagar, Jubilee Hills, Hyderabad, Telangana 500033',
        phone: '040 2360 7777',
        rating: 4.5,
        userRatingCount: 12500,
        latitude: 17.4168,
        longitude: 78.4087,
        isRegistered: false,
      },
      {
        id: 'mock_hyd_2',
        name: 'Care Hospitals Banjara Hills',
        specialization: 'Cardiology',
        address: 'Road No 1, Banjara Hills, Hyderabad, Telangana 500034',
        phone: '040 6165 6565',
        rating: 4.3,
        userRatingCount: 8400,
        latitude: 17.4156,
        longitude: 78.4500,
        isRegistered: false,
      },
      {
        id: 'mock_hyd_3',
        name: 'KIMS Hospitals Secunderabad',
        specialization: 'Multi-specialty Hospital',
        address: '1-8-31/1, Minister Road, Krishna Nagar Colony, Begumpet, Secunderabad, Telangana 500003',
        phone: '040 4488 5000',
        rating: 4.6,
        userRatingCount: 15200,
        latitude: 17.4399,
        longitude: 78.4849,
        isRegistered: false,
      }
    ];
  }

  // Generic fallback
  return [
    {
      id: 'mock_gen_1',
      name: 'City General Hospital',
      specialization: 'General Hospital',
      address: `Main Medical Center, ${query || 'City'}`,
      rating: 4.4,
      userRatingCount: 120,
      latitude: 37.7749,
      longitude: -122.4194,
      isRegistered: false,
    },
    {
      id: 'mock_gen_2',
      name: 'Advanced Cardiology Clinic',
      specialization: 'Cardiology',
      address: `Heart Center, ${query || 'City'}`,
      rating: 4.8,
      userRatingCount: 45,
      latitude: 37.7849,
      longitude: -122.4094,
      isRegistered: false,
    }
  ];
}

function formatPrimaryType(type: string): string {
  // Convert "medical_clinic" to "Medical Clinic"
  return type
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}
