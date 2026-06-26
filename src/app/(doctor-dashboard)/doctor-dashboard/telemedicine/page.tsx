'use client';

import React, { useState, useEffect } from 'react';
import { motion, Variants } from 'framer-motion';
import { Video, Calendar, Clock, Loader2, Link as LinkIcon, ExternalLink } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { getDoctorTelemedicineAppointments, updateAppointmentMeetingLink } from '@/app/actions/doctorDashboard';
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

export default function DoctorTelemedicinePage() {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [generatingFor, setGeneratingFor] = useState<string | null>(null);

  useEffect(() => {
    loadAppointments();
  }, []);

  const loadAppointments = async () => {
    try {
      const data = await getDoctorTelemedicineAppointments();
      setAppointments(data.appointments || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load telemedicine appointments');
    } finally {
      setLoading(false);
    }
  };

  const generateLink = async (appt: any) => {
    setGeneratingFor(appt.id);
    try {
      // Auto-generate a Jitsi link based on appointment ID and patient name
      const roomName = `HealthyFamily-${appt.id.substring(0, 8)}-${appt.patient_profiles?.name?.replace(/\\s+/g, '') || 'Patient'}`;
      const meetLink = `https://meet.jit.si/${roomName}`;
      
      const res = await updateAppointmentMeetingLink(appt.id, meetLink);
      if (res.success) {
        toast.success('Meeting link generated and sent to patient!');
        loadAppointments();
      } else {
        toast.error('Failed to save meeting link');
      }
    } catch (err) {
      toast.error('An error occurred');
    } finally {
      setGeneratingFor(null);
    }
  };

  const handleJoinCall = (link: string) => {
    window.open(link, '_blank');
  };

  const upcoming = appointments.filter(a => new Date(a.date_time) >= new Date());
  const past = appointments.filter(a => new Date(a.date_time) < new Date());

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-6 pb-20">
      <motion.div variants={itemVariants} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Video className="w-6 h-6 text-primary" />
            Telemedicine Hub
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Manage virtual consultations with your patients.</p>
        </div>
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
                  const isJoinable = Math.abs(date.getTime() - new Date().getTime()) < 1000 * 60 * 15; // 15 mins window

                  return (
                    <Card key={appt.id} className="overflow-hidden border-border/50 bg-card/60 backdrop-blur-xl shadow-lg relative">
                      {isJoinable && appt.meeting_link && <div className="absolute top-0 left-0 w-full h-1 bg-green-500 animate-pulse" />}
                      <CardContent className="p-5">
                        <div className="flex items-start gap-4">
                          <Avatar className="w-12 h-12 shadow-sm ring-2 ring-background border border-border/50">
                            <AvatarFallback className="bg-primary/10 text-primary font-bold">
                              {appt.patient_profiles?.name?.substring(0, 2).toUpperCase() || 'PT'}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <h3 className="text-sm font-bold text-foreground truncate">{appt.patient_profiles?.name}</h3>
                            <p className="text-xs text-muted-foreground mt-0.5">{appt.title}</p>
                            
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

                        <div className="mt-5">
                          {appt.meeting_link ? (
                            <Button 
                              onClick={() => handleJoinCall(appt.meeting_link)}
                              className={`w-full gap-2 ${isJoinable ? 'bg-green-600 hover:bg-green-700 animate-pulse-subtle shadow-green-500/20' : ''}`}
                              variant={isJoinable ? 'default' : 'secondary'}
                            >
                              <Video className="w-4 h-4" />
                              {isJoinable ? 'Join Call Now' : 'Enter Waiting Room'}
                            </Button>
                          ) : (
                            <Button 
                              onClick={() => generateLink(appt)}
                              disabled={generatingFor === appt.id}
                              className="w-full gap-2"
                              variant="outline"
                            >
                              {generatingFor === appt.id ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <LinkIcon className="w-4 h-4" />
                              )}
                              Generate Meeting Link
                            </Button>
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
                    You don't have any virtual visits scheduled right now.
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
                      <Video className="w-5 h-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-medium text-foreground truncate">{appt.patient_profiles?.name}</h4>
                      <p className="text-xs text-muted-foreground">{format(new Date(appt.date_time), 'MMM d, yyyy • h:mm a')}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </>
      )}
    </motion.div>
  );
}
