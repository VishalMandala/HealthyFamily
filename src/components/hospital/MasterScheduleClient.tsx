'use client';

import React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { format } from 'date-fns';
import { Calendar as CalendarIcon, Clock, Filter, X } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface MasterScheduleClientProps {
  appointments: any[];
  filterOptions: {
    departments: string[];
    doctors: { id: string; name: string }[];
  };
}

export function MasterScheduleClient({ appointments, filterOptions }: MasterScheduleClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentDept = searchParams.get('department') || 'all';
  const currentDoc = searchParams.get('doctorId') || 'all';
  const currentDate = searchParams.get('dateStart') || '';

  const updateFilters = (key: string, value: string | null) => {
    const val = value || '';
    const params = new URLSearchParams(searchParams.toString());
    if (val && val !== 'all') {
      params.set(key, val);
      // If date is set, we set both dateStart and dateEnd for a single day filter for simplicity
      if (key === 'dateStart') {
        params.set('dateEnd', val);
      }
    } else {
      params.delete(key);
      if (key === 'dateStart') params.delete('dateEnd');
    }
    router.push(`?${params.toString()}`);
  };

  const clearFilters = () => {
    router.push('?');
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'completed': return 'bg-green-100 text-green-800 border-green-200';
      case 'scheduled': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'cancelled': return 'bg-red-100 text-red-800 border-red-200';
      case 'in-progress': return 'bg-amber-100 text-amber-800 border-amber-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const hasActiveFilters = currentDept !== 'all' || currentDoc !== 'all' || currentDate !== '';

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="w-full h-48 md:h-64 rounded-xl overflow-hidden relative shadow-lg mb-8 group">
        <img 
          src="/banner_hospital_admin_in_1782754198373.png" 
          alt="Hospital Administration Master Schedule"
          className="w-full h-full object-cover transform transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex flex-col justify-end p-6">
          <h2 className="text-3xl md:text-4xl font-bold text-white tracking-tight mb-2">Master Schedule</h2>
          <p className="text-white/90 max-w-2xl text-lg">
            Monitor and manage patient flow across all departments in real-time.
          </p>
        </div>
      </div>

      {/* Filters Bar */}
      <Card className="border-none shadow-md bg-white/50 backdrop-blur-sm">
        <CardContent className="p-4 md:p-6">
          <div className="flex flex-col md:flex-row gap-4 items-end md:items-center">
            <div className="flex items-center gap-2 text-muted-foreground mb-2 md:mb-0">
              <Filter className="h-5 w-5 text-primary" />
              <span className="font-semibold text-foreground">Filters:</span>
            </div>
            
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-4 w-full">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Date</label>
                <Input 
                  type="date" 
                  value={currentDate}
                  onChange={(e) => updateFilters('dateStart', e.target.value)}
                  className="bg-white shadow-sm border-muted transition-colors focus-visible:ring-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Department</label>
                <Select value={currentDept} onValueChange={(v) => updateFilters('department', v)}>
                  <SelectTrigger className="bg-white shadow-sm border-muted transition-colors focus:ring-primary">
                    <SelectValue placeholder="All Departments" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Departments</SelectItem>
                    {filterOptions.departments.map(dept => (
                      <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Doctor</label>
                <Select value={currentDoc} onValueChange={(v) => updateFilters('doctorId', v)}>
                  <SelectTrigger className="bg-white shadow-sm border-muted transition-colors focus:ring-primary">
                    <SelectValue placeholder="All Doctors" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Doctors</SelectItem>
                    {filterOptions.doctors.map(doc => (
                      <SelectItem key={doc.id} value={doc.id}>{doc.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {hasActiveFilters && (
              <Button variant="ghost" onClick={clearFilters} className="text-red-500 hover:text-red-600 hover:bg-red-50 font-medium">
                <X className="h-4 w-4 mr-2" />
                Clear
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Appointments Table */}
      <Card className="border-none shadow-xl overflow-hidden bg-white/80 backdrop-blur-md">
        <CardHeader className="bg-gradient-to-r from-primary/10 to-transparent border-b border-primary/5 pb-4">
          <CardTitle className="flex items-center justify-between text-xl">
            <span className="text-primary font-bold">Schedule Details</span>
            <Badge variant="secondary" className="bg-white text-primary font-bold text-sm px-4 py-1.5 shadow-sm border border-primary/10">
              {appointments.length} {appointments.length === 1 ? 'Appointment' : 'Appointments'}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow className="hover:bg-transparent border-b-muted/50">
                <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase tracking-wider text-xs">Time</TableHead>
                <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase tracking-wider text-xs">Patient</TableHead>
                <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase tracking-wider text-xs">Doctor & Department</TableHead>
                <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase tracking-wider text-xs">Type</TableHead>
                <TableHead className="py-4 px-6 font-bold text-muted-foreground uppercase tracking-wider text-xs">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {appointments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-64 text-center">
                    <div className="flex flex-col items-center justify-center text-muted-foreground">
                      <CalendarIcon className="h-16 w-16 mb-4 text-primary/20" />
                      <p className="text-xl font-bold text-foreground mb-1">No appointments found</p>
                      <p className="text-sm">Try adjusting your filters to see more results.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                appointments.map((appt) => {
                  const patient = appt.patient;
                  const date = new Date(appt.date_time);
                  
                  return (
                    <TableRow key={appt.id} className="hover:bg-primary/5 transition-all duration-200 group cursor-default border-b-muted/30">
                      <TableCell className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="font-bold flex items-center gap-1.5 text-foreground">
                            <CalendarIcon className="h-4 w-4 text-primary/70" />
                            {format(date, 'MMM d, yyyy')}
                          </span>
                          <span className="text-sm text-muted-foreground flex items-center gap-1.5 mt-1 font-semibold">
                            <Clock className="h-4 w-4 text-primary/50" />
                            {format(date, 'h:mm a')}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="px-6 py-4">
                        {patient ? (
                          <div className="flex items-center gap-3">
                            <Avatar className="h-12 w-12 border-2 border-background shadow-md group-hover:scale-105 transition-transform duration-300">
                              <AvatarImage src={patient.avatar_url || ''} alt={patient.name} />
                              <AvatarFallback className="bg-gradient-to-br from-primary/20 to-primary/10 text-primary font-bold">{patient.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <span className="font-bold text-foreground">{patient.name}</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground italic font-medium">Unknown Patient</span>
                        )}
                      </TableCell>
                      <TableCell className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="font-bold text-foreground">{appt.doctor_name}</span>
                          <span className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                            <Badge variant="outline" className="font-semibold text-xs py-0.5 px-2 bg-white/50 border-primary/20 text-primary">{appt.department}</Badge>
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="px-6 py-4">
                        <span className="capitalize font-bold text-primary/80 bg-primary/10 px-3 py-1.5 rounded-lg text-xs tracking-wide">
                          {appt.type?.replace('-', ' ')}
                        </span>
                      </TableCell>
                      <TableCell className="px-6 py-4">
                        <Badge variant="outline" className={`font-bold border shadow-sm px-3 py-1 text-xs tracking-wide ${getStatusColor(appt.status)}`}>
                          {appt.status?.charAt(0).toUpperCase() + appt.status?.slice(1)}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
