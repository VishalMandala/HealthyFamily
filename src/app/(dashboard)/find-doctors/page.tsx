'use client';

import React, { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, MapPin, Star, CalendarPlus, CheckCircle2, Navigation } from 'lucide-react';
import { useFamilyStore } from '@/lib/store';
import { DoctorMap } from '@/components/doctors/DoctorMap';
import { BookAppointmentModal } from '@/components/doctors/BookAppointmentModal';
import { Building2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

import { getGlobalDoctors } from '@/app/actions/doctors';
import { searchGooglePlaces, PlaceResult } from '@/app/actions/places';

export default function FindDoctorsPage() {
  const [doctors, setDoctors] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [showMap, setShowMap] = useState(false);
  const [bookingDoctor, setBookingDoctor] = useState<any>(null);
  const [bookingSuccess, setBookingSuccess] = useState<string | null>(null);
  const [locatedDoctor, setLocatedDoctor] = useState<any>(null);
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);

  const requestLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
          toast.success("Location retrieved successfully.");
        },
        (error) => {
          if (error.code === error.PERMISSION_DENIED) {
            toast.error("Location access denied. Please enable it in your browser settings.");
          } else {
            console.warn("Geolocation issue:", error.message);
            toast.error("Unable to retrieve your location. " + error.message);
          }
        }
      );
    } else {
      toast.error("Geolocation is not supported by this browser.");
    }
  };

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 500);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  useEffect(() => {
    fetchDoctors(debouncedQuery);
  }, [debouncedQuery]);

  const fetchDoctors = async (query: string) => {
    setLoading(true);

    try {
      // 1. Fetch Registered Doctors from our Database
      const registeredDoctors = await getGlobalDoctors();
      
      const formattedRegistered = registeredDoctors.map((d: any) => ({
        ...d,
        isRegistered: true,
        address: d.doctor_hospitals?.[0]?.hospitals?.address || `${d.city}, ${d.state}`,
      }));

      // 2. Fetch Unregistered Doctors from Google Places
      // Pass the userLocation to google places search if available, but for now we just use it for the map center
      const googleDoctors = await searchGooglePlaces(query);

      // 3. Merge them (Registered first)
      setDoctors([...formattedRegistered, ...googleDoctors]);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchDoctors(searchQuery);
  };

  const filteredDoctors = doctors.filter(doc => {
    if (!debouncedQuery) return true;
    const lowerQ = debouncedQuery.toLowerCase();
    return doc.name.toLowerCase().includes(lowerQ) || 
           doc.specialization?.toLowerCase().includes(lowerQ) ||
           doc.city?.toLowerCase().includes(lowerQ);
  });

  const mappableDoctors = filteredDoctors.filter((d: any) => d.latitude && d.longitude);

  return (
    <div className="flex flex-col lg:flex-row gap-6 animate-fade-in lg:h-[calc(100vh-100px)] lg:overflow-hidden pb-12 lg:pb-0">
      
      {/* Left Column: List & Search */}
      <div className="w-full lg:w-[400px] xl:w-[450px] flex flex-col shrink-0 h-full lg:overflow-hidden">
        
        {/* Header & Search */}
        <div className="pb-4 shrink-0 px-1">
          <div className="flex justify-between items-start gap-4 mb-6">
            <div>
              <h2 className="text-3xl font-bold tracking-tight text-foreground text-gradient-primary">Find a Specialist</h2>
              <p className="text-muted-foreground mt-2">Locate and book appointments with top-rated doctors nearby.</p>
            </div>
            {/* Mobile Map Toggle */}
            <Button 
              variant={showMap ? "secondary" : "outline"} 
              className="lg:hidden gap-2 shrink-0"
              onClick={() => setShowMap(!showMap)}
              disabled={mappableDoctors.length === 0}
            >
              <Navigation className="w-4 h-4" />
              {showMap ? 'List' : 'Map'}
            </Button>
          </div>

          <div className="relative flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                placeholder="Search by name, specialty, or city..."
                className="pl-12 h-14 rounded-2xl bg-card shadow-healthcare-sm border-border/50 text-base focus-visible:ring-primary/50"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Button 
              variant="outline" 
              className={`h-14 px-4 rounded-2xl shrink-0 border-border/50 shadow-sm ${userLocation ? 'bg-primary/10 text-primary border-primary/20' : ''}`}
              title="Use my location"
              onClick={requestLocation}
            >
              <MapPin className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Scrollable List */}
        <div className={`flex-1 lg:overflow-y-auto px-1 pb-20 lg:pb-6 space-y-4 ${showMap ? 'hidden lg:block' : 'block'} scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent pr-2`}>
          {loading ? (
            <div className="space-y-4 animate-pulse">
              {[1,2,3,4].map(i => (
                <div key={i} className="h-40 bg-muted/50 rounded-2xl border border-border/50" />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredDoctors.map(doctor => {
                const isBooked = bookingSuccess === doctor.id;

                return (
                  <Card key={doctor.id} className={`card-healthcare group flex hover:shadow-lg transition-all relative overflow-hidden border-border/50 cursor-pointer ${locatedDoctor?.id === doctor.id ? 'ring-2 ring-primary' : ''}`} onClick={() => setLocatedDoctor(doctor)}>
                    <CardContent className="p-4 flex flex-col sm:flex-row gap-4 w-full">
                      {/* Left: Avatar */}
                      <div className={`w-14 h-14 rounded-xl flex items-center justify-center text-white font-bold text-xl shrink-0 ${doctor.isRegistered ? 'bg-gradient-primary shadow-glow-blue' : 'bg-muted-foreground/20 text-muted-foreground shadow-sm'}`}>
                        {doctor.name.charAt(0)}
                      </div>
                      
                      {/* Right: Info */}
                      <div className="flex-1 flex flex-col justify-center min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 truncate">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-lg font-bold text-foreground leading-tight truncate">{doctor.name}</h3>
                              {doctor.isRegistered && (
                                <span className="flex items-center gap-1 bg-[#22C55E]/10 text-[#22C55E] text-[10px] uppercase font-bold px-2 py-0.5 rounded-full shrink-0">
                                  <CheckCircle2 className="w-3 h-3" /> Verified
                                </span>
                              )}
                            </div>
                            <p className="text-primary font-semibold text-sm mt-0.5 capitalize truncate">{doctor.specialization || 'Clinic'}</p>
                            {doctor.booking_links && (doctor.booking_links.calendly || doctor.booking_links.google) && (
                              <span className="flex items-center gap-1 bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 w-fit mt-1">
                                <CalendarPlus className="w-3 h-3" /> Express Booking Available
                              </span>
                            )}
                          </div>
                          {doctor.rating > 0 && (
                            <div className="flex items-center gap-1 text-amber-500 font-bold text-sm shrink-0">
                              <Star className="w-4 h-4 fill-current" />
                              {doctor.rating} {doctor.userRatingCount ? <span className="text-muted-foreground font-normal text-xs">({doctor.userRatingCount})</span> : ''}
                            </div>
                          )}
                        </div>

                        {doctor.address && (
                          <p className="text-sm text-muted-foreground mt-2 line-clamp-1 flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{doctor.address}</span>
                          </p>
                        )}

                        {/* Actions */}
                        <div className="mt-4 flex flex-wrap items-center gap-2">
                          {doctor.isRegistered ? (
                            isBooked ? (
                              <Button size="sm" variant="secondary" className="flex-1 sm:flex-none gap-2 bg-[#22C55E]/10 text-[#22C55E] hover:bg-[#22C55E]/20" onClick={(e) => e.stopPropagation()}>
                                <CheckCircle2 className="w-4 h-4" /> Booked
                              </Button>
                            ) : (
                              <Button size="sm" className="flex-1 sm:flex-none gap-2 shadow-glow-blue" onClick={(e) => { e.stopPropagation(); setBookingDoctor(doctor); }}>
                                <CalendarPlus className="w-4 h-4" /> Book Appt
                              </Button>
                            )
                          ) : (
                            <Button size="sm" variant="outline" className="flex-1 sm:flex-none gap-2" onClick={(e) => { e.stopPropagation(); doctor.phone ? window.open(`tel:${doctor.phone}`) : alert('Invitation Sent!'); }}>
                              {doctor.phone ? 'Call Clinic' : 'Invite'}
                            </Button>
                          )}
                          <Button 
                            size="sm" 
                            variant="secondary" 
                            className="flex-1 sm:flex-none gap-2" 
                            onClick={(e) => {
                              e.stopPropagation();
                              const dest = (doctor.latitude && doctor.longitude) 
                                ? `${doctor.latitude},${doctor.longitude}`
                                : encodeURIComponent(doctor.address || doctor.name);
                              window.open(`https://www.google.com/maps/dir/?api=1&destination=${dest}`, '_blank');
                            }}
                          >
                            <MapPin className="w-4 h-4" /> Directions
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}

              {filteredDoctors.length === 0 && (
                <div className="py-16 text-center bg-card/50 rounded-2xl border border-border/50">
                  <div className="w-16 h-16 bg-muted/50 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Search className="w-8 h-8 text-muted-foreground/50" />
                  </div>
                  <h3 className="text-lg font-medium text-foreground">No doctors found</h3>
                  <p className="text-muted-foreground mt-2 text-sm">Adjust your search to find specialists nearby.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Map */}
      <div className={`flex-1 rounded-3xl overflow-hidden border border-border/50 shadow-xl bg-card relative ${showMap ? 'block h-[400px] lg:h-auto' : 'hidden'} lg:block`}>
        {mappableDoctors.length > 0 || userLocation ? (
          <DoctorMap
            doctors={mappableDoctors}
            locatedDoctor={locatedDoctor}
            userLocation={userLocation}
            onDoctorClick={(d) => setBookingDoctor(d)}
            height="100%"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-muted/10 text-muted-foreground">
            <MapPin className="w-12 h-12 mb-4 opacity-20" />
            <p>No map data available</p>
          </div>
        )}
      </div>

      {/* Booking Modal */}
      {bookingDoctor && (
        <BookAppointmentModal 
          doctor={bookingDoctor}
          hospital={bookingDoctor.doctor_hospitals?.find((dh: any) => dh.is_primary)?.hospitals || bookingDoctor.doctor_hospitals?.[0]?.hospitals}
          onClose={() => setBookingDoctor(null)}
          onSuccess={() => {
            setBookingSuccess(bookingDoctor.id);
            setBookingDoctor(null);
            setTimeout(() => setBookingSuccess(null), 5000);
          }}
        />
      )}
    </div>
  );
}
