'use client';

import React, { useState, useEffect } from 'react';
import { motion, Variants } from 'framer-motion';
import { Video, Calendar, Clock, Loader2, Plus, Stethoscope, ChevronRight, CreditCard } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { getTelemedicineAppointments } from '@/app/actions/telemedicine';
import { BookConsultationModal } from '@/components/telemedicine/BookConsultationModal';
import { RatingModal } from '@/components/telemedicine/RatingModal';
import Link from 'next/link';
import { format } from 'date-fns';
import { toast } from 'sonner';

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.06 } },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } },
};

export default function TelemedicinePage() {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [ratingEntity, setRatingEntity] = useState<{ id: string, name: string } | null>(null);

  useEffect(() => {
    loadAppointments();
  }, []);

  const loadAppointments = async () => {
    try {
      const data = await getTelemedicineAppointments();
      setAppointments(data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  const handleBookingSuccess = (newAppt: any) => {
    setShowBookingModal(false);
    loadAppointments();
    toast.success('Consultation booked successfully!');
  };

  const upcoming = appointments.filter(a => new Date(a.date_time) >= new Date());
  const past = appointments.filter(a => new Date(a.date_time) < new Date());

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-6 pb-20">
      <motion.div variants={itemVariants} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Video className="w-6 h-6 text-primary" />
            Telemedicine
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Manage your virtual consultations.</p>
        </div>
        <Button onClick={() => setShowBookingModal(true)} size="sm" className="gap-2">
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Book Consultation</span>
          <span className="sm:hidden">Book</span>
        </Button>
      </motion.div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <>
          <motion.div variants={itemVariants} className="space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Upcoming Consultations</h2>
            {upcoming.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {upcoming.map((appt) => {
                  const date = new Date(appt.date_time);
                  // Calculate if it's happening right now or within next 10 mins
                  const isJoinable = Math.abs(date.getTime() - new Date().getTime()) < 1000 * 60 * 15; // 15 mins window

                  return (
                    <Card key={appt.id} className="overflow-hidden border-border/50 bg-card/60 backdrop-blur-xl shadow-lg relative">
                      {isJoinable && <div className="absolute top-0 left-0 w-full h-1 bg-green-500 animate-pulse" />}
                      <CardContent className="p-5">
                        <div className="flex items-start gap-4">
                          <Avatar className="w-12 h-12 shadow-sm ring-2 ring-background border border-border/50">
                            <AvatarFallback className="bg-primary/10 text-primary font-bold">
                              {appt.doctor_name?.substring(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <h3 className="text-sm font-bold text-foreground truncate">{appt.title}</h3>
                            <p className="text-xs text-muted-foreground mt-0.5">{appt.doctors?.specialization || 'Doctor'}</p>
                            
                            <div className="flex flex-wrap items-center gap-3 mt-3">
                              <Badge variant="secondary" className="bg-primary/5 text-primary border-primary/20 gap-1.5 px-2 py-0.5">
                                <Calendar className="w-3 h-3" />
                                {format(date, 'MMM d, yyyy')}
                              </Badge>
                              <Badge variant="secondary" className="bg-primary/5 text-primary border-primary/20 gap-1.5 px-2 py-0.5">
                                <Clock className="w-3 h-3" />
                                {format(date, 'h:mm a')}
                              </Badge>
                            </div>
                          </div>
                        </div>

                        <div className="mt-5 flex gap-3">
                          {appt.payment_status === 'pending' ? (
                            <Link href={`/checkout/${appt.id}`} className="flex-1">
                              <Button className="w-full gap-2 bg-amber-600 hover:bg-amber-700 text-white shadow-amber-500/20">
                                <CreditCard className="w-4 h-4" />
                                Pay Now
                              </Button>
                            </Link>
                          ) : (
                            <Link href={`/telemedicine/${appt.id}`} className="flex-1">
                              <Button 
                                className={`w-full gap-2 ${isJoinable ? 'bg-green-600 hover:bg-green-700 animate-pulse-subtle shadow-green-500/20' : ''}`}
                                variant={isJoinable ? 'default' : 'secondary'}
                              >
                                <Video className="w-4 h-4" />
                                {isJoinable ? 'Join Call Now' : 'Enter Waiting Room'}
                              </Button>
                            </Link>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            ) : (
              <Card className="border-dashed bg-transparent shadow-none">
                <CardContent className="py-12 flex flex-col items-center justify-center text-center">
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                    <Calendar className="w-8 h-8 text-primary" />
                  </div>
                  <h3 className="font-semibold text-foreground">No Upcoming Consultations</h3>
                  <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                    You don't have any virtual visits scheduled. Book a consultation to see a doctor from home.
                  </p>
                </CardContent>
              </Card>
            )}
          </motion.div>

          {past.length > 0 && (
            <motion.div variants={itemVariants} className="space-y-4 pt-4">
              <h2 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Past Consultations</h2>
              <div className="space-y-3">
                {past.map(appt => (
                  <div key={appt.id} className="flex items-center gap-4 p-4 rounded-xl border border-border/50 bg-card hover:bg-muted/30 transition-colors">
                    <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                      <Stethoscope className="w-5 h-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-medium text-foreground truncate">{appt.title}</h4>
                      <p className="text-xs text-muted-foreground">{format(new Date(appt.date_time), 'MMM d, yyyy • h:mm a')}</p>
                    </div>
                    {appt.doctor_id && (
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="text-xs"
                        onClick={(e) => {
                          e.preventDefault();
                          setRatingEntity({ id: appt.doctor_id, name: appt.doctor_name || 'Doctor' });
                        }}
                      >
                        Rate Visit
                      </Button>
                    )}
                    <ChevronRight className="w-5 h-5 text-muted-foreground" />
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </>
      )}

      {showBookingModal && (
        <BookConsultationModal 
          onClose={() => setShowBookingModal(false)}
          onSuccess={handleBookingSuccess}
        />
      )}
      
      {ratingEntity && (
        <RatingModal
          isOpen={true}
          onClose={() => setRatingEntity(null)}
          entityType="doctor"
          entityId={ratingEntity.id}
          entityName={ratingEntity.name}
        />
      )}
    </motion.div>
  );
}
