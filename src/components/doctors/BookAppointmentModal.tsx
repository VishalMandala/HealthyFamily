'use client';
import { formatProfileName } from '@/lib/utils';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, Clock, User, ChevronRight, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useProfileStore, useVisitStore } from '@/lib/store';
import { format, addDays } from 'date-fns';

interface BookAppointmentModalProps {
  doctor: any;
  hospital: any;
  onClose: () => void;
  onSuccess: () => void;
}

export function BookAppointmentModal({ doctor, hospital, onClose, onSuccess }: BookAppointmentModalProps) {
  const { profiles } = useProfileStore();
  const { addVisit } = useVisitStore();
  
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedProfileId, setSelectedProfileId] = useState<string>(profiles[0]?.id || '');
  const [selectedDate, setSelectedDate] = useState<Date>(addDays(new Date(), 1));
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [reasonCategory, setReasonCategory] = useState<string>('');
  const [reasonDetail, setReasonDetail] = useState<string>('');
  const [isBooking, setIsBooking] = useState(false);

  // Generate mock available dates (next 5 days)
  const availableDates = Array.from({ length: 5 }, (_, i) => addDays(new Date(), i + 1));
  
  // Generate mock time slots based on doctor ID and selected Date to make them seem realistic
  const timeSlots = ['09:00', '09:30', '10:00', '11:00', '11:30', '14:00', '14:30', '15:00', '16:00', '16:30'];
  // Dynamically calculate available slots based on the doctor and the currently selected date
  const availableSlots = timeSlots.filter((_, i) => (doctor.name.length + i + selectedDate.getDate()) % 3 !== 0);

  const handleBook = async () => {
    if (!selectedProfileId || !selectedTime) return;
    
    setIsBooking(true);
    
    // Create the visit date string by combining date and time
    const visitDate = new Date(selectedDate);
    const [hours, minutes] = selectedTime.split(':');
    visitDate.setHours(parseInt(hours), parseInt(minutes), 0, 0);

    // Assuming addVisit takes partial data and connects it.
    // We would ideally need familyId inside the Visit or just the profileId.
    const newVisit = {
      profileId: selectedProfileId,
      doctorId: doctor.id,
      visitDate: visitDate.toISOString(),
      reason: (reasonCategory === 'Other' ? reasonDetail.trim() : reasonCategory) || 'General Consultation',
      status: 'scheduled' as const,
      type: 'clinic' as const, // Or allow user to select 'online'
      isEmergency: false,
      prescriptionsGiven: [],
      testsOrdered: [],
    };

    await addVisit(newVisit);
    
    setIsBooking(false);
    onSuccess();
  };

  const hasExternalLinks = doctor.booking_links?.calendly || doctor.booking_links?.google;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-card w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden border border-border/50 flex flex-col max-h-[90vh]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-border/50 shrink-0">
            <div>
              <h2 className="text-xl font-bold text-foreground">Book Appointment</h2>
              <p className="text-sm text-muted-foreground mt-0.5">with {doctor.name}</p>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-muted transition-colors text-muted-foreground"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="overflow-y-auto p-6 space-y-6 flex-1">
            {step === 1 ? (
              <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
                {hasExternalLinks && (
                  <div className="space-y-3 bg-muted/30 p-4 rounded-xl border border-border/50">
                    <label className="text-sm font-semibold flex items-center gap-2">
                      <ExternalLink className="w-4 h-4 text-primary" /> Express Booking
                    </label>
                    <p className="text-xs text-muted-foreground mb-3">This doctor has connected their external calendar. You can book directly with them here:</p>
                    <div className="flex flex-col gap-2">
                      {doctor.booking_links?.calendly && (
                        <Button 
                          variant="outline" 
                          className="w-full justify-between hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200"
                          onClick={() => window.open(doctor.booking_links.calendly, '_blank')}
                        >
                          Book via Calendly <ExternalLink className="w-4 h-4 ml-2" />
                        </Button>
                      )}
                      {doctor.booking_links?.google && (
                        <Button 
                          variant="outline" 
                          className="w-full justify-between hover:bg-orange-50 hover:text-orange-600 hover:border-orange-200"
                          onClick={() => window.open(doctor.booking_links.google, '_blank')}
                        >
                          Book via Google Calendar <ExternalLink className="w-4 h-4 ml-2" />
                        </Button>
                      )}
                    </div>
                    <div className="relative py-4">
                      <div className="absolute inset-0 flex items-center">
                        <span className="w-full border-t border-border" />
                      </div>
                      <div className="relative flex justify-center text-xs uppercase">
                        <span className="bg-card px-2 text-muted-foreground font-semibold">Or book internally</span>
                      </div>
                    </div>
                  </div>
                )}
                {/* Patient Selection */}
                <div className="space-y-3">
                  <label className="text-sm font-semibold flex items-center gap-2">
                    <User className="w-4 h-4 text-primary" /> Who is this appointment for?
                  </label>
                  {profiles.length === 0 ? (
                    <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-xl">
                      <p className="text-sm text-amber-800 dark:text-amber-200">
                        You need to create a <strong>Patient Profile</strong> first before you can book an appointment. 
                        Please go to the <strong>Profiles</strong> tab to set up your primary profile.
                      </p>
                    </div>
                  ) : (
                    <Select value={selectedProfileId} onValueChange={(val) => setSelectedProfileId(val || '')}>
                      <SelectTrigger className="w-full h-12 px-4 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary/50">
                        <SelectValue placeholder="Select a family member">
                          {(val: any) => {
                            if (!val) return null;
                            const p = profiles.find(p => p.id === val);
                            if (!p) return null;
                            const formattedName = [p.firstName, p.lastName].filter(Boolean).join(' ') || 'Unknown Patient';
                            return formattedName
                              .split(/[._-]/)
                              .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                              .join(' ');
                          }}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent className="rounded-xl border-border shadow-xl">
                        {profiles.map(p => {
                          const formattedName = formatProfileName(p)
                            .split(/[._-]/)
                            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                            .join(' ');
                          return (
                            <SelectItem key={p.id} value={p.id} className="py-3 px-4 focus:bg-primary/10 focus:text-primary cursor-pointer transition-colors rounded-lg">
                              <span className="font-medium">{formattedName}</span>
                              <span className="text-muted-foreground ml-2 text-xs bg-muted px-2 py-0.5 rounded-full">Family Member</span>
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  )}
                </div>

                <div className="space-y-3">
                  <label className="text-sm font-semibold flex items-center gap-2">
                    <Clock className="w-4 h-4 text-primary" /> Reason for Visit
                  </label>
                  <Select 
                    value={reasonCategory} 
                    onValueChange={(val) => {
                      setReasonCategory(val || '');
                      if (val !== 'Other') setReasonDetail('');
                    }}
                  >
                    <SelectTrigger className="w-full h-12 px-4 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary/50">
                      <SelectValue placeholder="Select a reason">
                        {(val: any) => val}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-border shadow-xl">
                      <SelectItem value="Annual Checkup" className="py-2.5 px-4 focus:bg-primary/10 rounded-lg cursor-pointer">Annual Checkup</SelectItem>
                      <SelectItem value="Follow-up Visit" className="py-2.5 px-4 focus:bg-primary/10 rounded-lg cursor-pointer">Follow-up Visit</SelectItem>
                      <SelectItem value="Fever / Flu Symptoms" className="py-2.5 px-4 focus:bg-primary/10 rounded-lg cursor-pointer">Fever / Flu Symptoms</SelectItem>
                      <SelectItem value="Pain / Discomfort" className="py-2.5 px-4 focus:bg-primary/10 rounded-lg cursor-pointer">Pain / Discomfort</SelectItem>
                      <SelectItem value="Prescription Refill" className="py-2.5 px-4 focus:bg-primary/10 rounded-lg cursor-pointer">Prescription Refill</SelectItem>
                      <SelectItem value="Vaccination" className="py-2.5 px-4 focus:bg-primary/10 rounded-lg cursor-pointer">Vaccination / Immunization</SelectItem>
                      <SelectItem value="Other" className="py-2.5 px-4 focus:bg-primary/10 rounded-lg cursor-pointer border-t mt-1 pt-3">Other (Please specify)</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  {reasonCategory === 'Other' && (
                    <Input 
                      placeholder="Please briefly describe your reason for visit..." 
                      value={reasonDetail}
                      onChange={(e) => setReasonDetail(e.target.value)}
                      className="bg-background mt-3"
                    />
                  )}
                </div>

                <Button 
                  className="w-full h-12 text-base font-semibold" 
                  onClick={() => setStep(2)}
                  disabled={!selectedProfileId || !reasonCategory || (reasonCategory === 'Other' && !reasonDetail.trim())}
                >
                  Continue to Schedule <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            ) : (
              <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
                {/* Date Selection */}
                <div className="space-y-3">
                  <label className="text-sm font-semibold flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-primary" /> Select Date
                  </label>
                  <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                    {availableDates.map((date, i) => {
                      const isSelected = date.toDateString() === selectedDate.toDateString();
                      return (
                        <div
                          key={i}
                          onClick={() => {
                            setSelectedDate(date);
                            setSelectedTime('');
                          }}
                          className={`flex-shrink-0 w-16 p-2 rounded-2xl border text-center cursor-pointer transition-colors ${
                            isSelected 
                              ? 'border-primary bg-primary text-primary-foreground shadow-md' 
                              : 'border-border bg-card hover:bg-muted'
                          }`}
                        >
                          <p className="text-xs opacity-80">{format(date, 'EEE')}</p>
                          <p className="text-lg font-bold mt-1">{format(date, 'dd')}</p>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* Time Selection */}
                <div className="space-y-3">
                  <label className="text-sm font-semibold flex items-center gap-2">
                    <Clock className="w-4 h-4 text-primary" /> Available Slots
                  </label>
                  {availableSlots.length > 0 ? (
                    <div className="grid grid-cols-3 gap-2">
                      {availableSlots.map((time, i) => (
                        <div
                          key={i}
                          onClick={() => setSelectedTime(time)}
                          className={`p-2 rounded-lg border text-center cursor-pointer text-sm font-medium transition-colors ${
                            selectedTime === time 
                              ? 'border-primary bg-primary/10 text-primary' 
                              : 'border-border hover:bg-muted'
                          }`}
                        >
                          {time}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground bg-muted p-3 rounded-lg text-center">
                      No slots available for this date.
                    </p>
                  )}
                </div>
                
                {hospital && (
                  <div className="p-3 bg-muted/50 rounded-xl text-sm">
                    <span className="font-semibold block mb-1">Location:</span>
                    {hospital.name}<br/>
                    <span className="text-muted-foreground">{hospital.city}, {hospital.state}</span>
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  <Button variant="outline" className="flex-1" onClick={() => setStep(1)}>Back</Button>
                  <Button 
                    className="flex-1" 
                    onClick={handleBook}
                    disabled={!selectedTime || isBooking}
                  >
                    {isBooking ? 'Confirming...' : 'Confirm Booking'}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
