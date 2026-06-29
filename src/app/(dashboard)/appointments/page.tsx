'use client';

import React, { useState, useEffect } from 'react';
import {
  CalendarDays, Plus, ChevronLeft, ChevronRight,
  MapPin, Clock, Stethoscope, CalendarPlus,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useAppointmentStore, useProfileStore } from '@/lib/store';
import { APPOINTMENT_TYPES } from '@/lib/constants';
import { downloadIcs } from '@/lib/calendar-utils';
import { cn, formatProfileName } from '@/lib/utils';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, isSameMonth, addMonths, subMonths, startOfWeek, endOfWeek } from 'date-fns';
import { AddAppointmentDialog } from '@/components/appointments/AddAppointmentDialog';

export default function AppointmentsPage() {
  const { appointments } = useAppointmentStore();
  const { profiles } = useProfileStore();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  if (!mounted) return <div className="animate-pulse space-y-4"><div className="h-64 bg-muted rounded-xl" /></div>;

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);
  const calendarDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const getTypeInfo = (type: string) =>
    APPOINTMENT_TYPES.find(t => t.value === type) || APPOINTMENT_TYPES[6];

  const getAppointmentsForDate = (date: Date) =>
    appointments.filter(a => isSameDay(new Date(a.dateTime), date));

  const selectedDayApts = getAppointmentsForDate(selectedDate)
    .sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime());

  const avatarColors = ['#2563EB', '#14B8A6', '#EC4899', '#F59E0B'];

  const createGoogleCalendarUrl = (apt: any, profileName: string = 'Family Member') => {
    const text = encodeURIComponent(`${apt.title} - ${profileName}`);
    const details = encodeURIComponent(`Patient: ${profileName}\nDoctor: ${apt.doctorName || 'N/A'}\nNotes: ${apt.notes || ''}`);
    const location = encodeURIComponent(apt.hospital || '');
    
    // Format dates: YYYYMMDDTHHmmssZ
    const startDate = new Date(apt.dateTime);
    const duration = apt.endTime ? (new Date(apt.endTime).getTime() - new Date(apt.dateTime).getTime()) / 60000 : 30; // Default to 30 mins if not provided
    const endDate = new Date(startDate.getTime() + duration * 60 * 1000);
    
    const formatDate = (date: Date) => date.toISOString().replace(/-|:|\.\d\d\d/g, '');
    
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${text}&details=${details}&location=${location}&dates=${formatDate(startDate)}/${formatDate(endDate)}`;
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {appointments.filter(a => a.status === 'upcoming').length} upcoming appointment{appointments.filter(a => a.status === 'upcoming').length !== 1 ? 's' : ''}
        </p>
        <Button size="sm" className="gap-1.5" onClick={() => setIsAddModalOpen(true)}>
          <Plus className="w-4 h-4" /> New Appointment
        </Button>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Calendar */}
        <div className="lg:col-span-2">
          <Card className="card-healthcare">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <button
                  onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                  className="p-2 rounded-lg hover:bg-muted transition-colors touch-target"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <CardTitle className="text-base">
                  {format(currentMonth, 'MMMM yyyy')}
                </CardTitle>
                <button
                  onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                  className="p-2 rounded-lg hover:bg-muted transition-colors touch-target"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </CardHeader>
            <CardContent>
              {/* Day labels */}
              <div className="grid grid-cols-7 mb-2">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                  <div key={day} className="text-center text-xs font-medium text-muted-foreground py-2">
                    {day}
                  </div>
                ))}
              </div>

              {/* Calendar grid */}
              <div className="grid grid-cols-7 gap-1">
                {calendarDays.map((day) => {
                  const dayApts = getAppointmentsForDate(day);
                  const isSelected = isSameDay(day, selectedDate);
                  const isCurrentMonth = isSameMonth(day, currentMonth);
                  const isCurrentDay = isToday(day);

                  return (
                    <button
                      key={day.toISOString()}
                      onClick={() => setSelectedDate(day)}
                      className={cn(
                        'relative flex flex-col items-center py-2 rounded-lg transition-all touch-target text-sm',
                        isSelected
                          ? 'bg-primary text-primary-foreground'
                          : isCurrentDay
                          ? 'bg-primary/10 text-primary font-semibold'
                          : isCurrentMonth
                          ? 'hover:bg-muted text-foreground'
                          : 'text-muted-foreground/40'
                      )}
                    >
                      <span>{format(day, 'd')}</span>
                      {dayApts.length > 0 && (
                        <div className="flex gap-0.5 mt-1">
                          {dayApts.slice(0, 3).map((apt) => {
                            const typeInfo = getTypeInfo(apt.type);
                            return (
                              <div
                                key={apt.id}
                                className="w-1.5 h-1.5 rounded-full"
                                style={{ backgroundColor: isSelected ? '#fff' : typeInfo.color }}
                              />
                            );
                          })}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="flex flex-wrap gap-3 mt-4 pt-4 border-t border-border">
                {APPOINTMENT_TYPES.slice(0, 5).map((type) => (
                  <div key={type.value} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: type.color }} />
                    <span>{type.label}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Selected day's appointments */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-foreground">
            {isToday(selectedDate) ? 'Today' : format(selectedDate, 'EEEE, MMM d')}
          </h3>

          {selectedDayApts.length > 0 ? (
            <div className="space-y-3">
              {selectedDayApts.map((apt) => {
                const typeInfo = getTypeInfo(apt.type);
                const profile = profiles.find(p => p.id === apt.profileId);
                const profileIdx = profiles.findIndex(p => p.id === apt.profileId);

                return (
                  <Card key={apt.id} className="card-healthcare overflow-hidden">
                    <div className="h-1" style={{ backgroundColor: typeInfo.color }} />
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <Avatar className="w-8 h-8 flex-shrink-0 mt-0.5">
                          <AvatarFallback
                            className="text-[10px] font-semibold text-white"
                            style={{ backgroundColor: avatarColors[profileIdx % avatarColors.length] }}
                          >
                            {profile ? formatProfileName(profile).split(' ').map((n: string) => n[0]).join('') : '?'}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-medium text-foreground">{apt.title}</h4>
                          <p className="text-xs text-muted-foreground mt-0.5">{profile ? formatProfileName(profile) : ''}</p>

                          <div className="space-y-1.5 mt-3">
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <Clock className="w-3.5 h-3.5" />
                              <span>{format(new Date(apt.dateTime), 'h:mm a')}</span>
                            </div>
                            {apt.doctorName && (
                              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <Stethoscope className="w-3.5 h-3.5" />
                                <span>{apt.doctorName}</span>
                              </div>
                            )}
                            {apt.hospital && (
                              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <MapPin className="w-3.5 h-3.5" />
                                <span className="line-clamp-1">{apt.hospital}</span>
                              </div>
                            )}
                          </div>

                          {apt.notes && (
                            <p className="text-[11px] text-primary mt-2">📝 {apt.notes}</p>
                          )}

                          <div className="flex items-center justify-between mt-3">
                            <Badge
                              className="text-[10px]"
                              style={{ backgroundColor: `${typeInfo.color}15`, color: typeInfo.color, border: 'none' }}
                            >
                              {typeInfo.icon} {typeInfo.label}
                            </Badge>
                            
                            <div className="flex items-center gap-2">
                              <a 
                                href={createGoogleCalendarUrl(apt, profile ? formatProfileName(profile) : 'Family Member')} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="flex items-center gap-1.5 text-[10px] font-medium text-blue-600 dark:text-blue-400 hover:text-blue-800 transition-colors bg-blue-50 dark:bg-blue-950/30 px-2 py-1 rounded-md"
                              >
                                <CalendarPlus className="w-3.5 h-3.5" />
                                Google
                              </a>
                              <button
                                onClick={() => downloadIcs({
                                  title: apt.title,
                                  description: apt.notes || 'Scheduled via HealthyFamily',
                                  startTime: new Date(apt.dateTime).toISOString(),
                                  endTime: apt.endTime ? new Date(apt.endTime).toISOString() : new Date(new Date(apt.dateTime).getTime() + 30 * 60000).toISOString(),
                                  location: apt.hospital || apt.type,
                                })}
                                className="flex items-center gap-1.5 text-[10px] font-medium text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded-md"
                              >
                                <CalendarPlus className="w-3.5 h-3.5" />
                                Apple
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <Card className="card-healthcare">
              <CardContent className="py-12 text-center">
                <CalendarDays className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">
                  No appointments on this day
                </p>
                <Button variant="outline" size="sm" className="mt-3 gap-1.5" onClick={() => setIsAddModalOpen(true)}>
                  <Plus className="w-3.5 h-3.5" /> Schedule
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <AddAppointmentDialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen} />
    </div>
  );
}
