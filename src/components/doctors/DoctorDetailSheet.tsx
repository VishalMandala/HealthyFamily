'use client';

import React from 'react';
import { motion } from 'framer-motion';
import {
  X, Phone, Mail, MapPin, Star, Clock, Building2,
  Calendar, ChevronRight, Navigation, IndianRupee,
  Stethoscope, GraduationCap, FileText,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { useVisitStore, useDoctorStore } from '@/lib/store';
import { formatAddress, getDirectionsUrl } from '@/lib/google-maps';
import type { DoctorProfile, DoctorSpecialization } from '@/lib/types';
import { format } from 'date-fns';

// ── Spec color helper ───────────────────────────────────────

const SPEC_COLORS: Record<string, string> = {
  general: '#2563EB', pediatrics: '#EC4899', cardiology: '#EF4444',
  dermatology: '#F59E0B', orthopedics: '#14B8A6', gynecology: '#A855F7',
  neurology: '#6366F1', ophthalmology: '#06B6D4', ent: '#84CC16',
  psychiatry: '#8B5CF6', dentistry: '#0EA5E9', pulmonology: '#10B981',
  gastroenterology: '#F97316', endocrinology: '#E11D48', other: '#64748B',
};

function getSpecColor(spec: string): string {
  return SPEC_COLORS[spec] || '#64748B';
}

// ── Working Hours Component ─────────────────────────────────

function WorkingHoursGrid({ hours }: { hours: Record<string, any> }) {
  const days = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  const dayLabels: Record<string, string> = {
    mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday',
    thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday',
  };

  if (!hours || Object.keys(hours).length === 0) return null;

  return (
    <div className="space-y-2">
      {days.map((day) => {
        const slot = hours[day];
        return (
          <div key={day} className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground font-medium w-24">{dayLabels[day]}</span>
            {slot ? (
              <span className="text-foreground font-semibold">{slot.start} – {slot.end}</span>
            ) : (
              <span className="text-muted-foreground italic">Closed</span>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Main Sheet ──────────────────────────────────────────────

export function DoctorDetailSheet({
  doctor,
  onClose,
}: {
  doctor: DoctorProfile;
  onClose: () => void;
}) {
  const { getVisitsForDoctor } = useVisitStore();
  const { getHospitalsForDoctor } = useDoctorStore();

  const doctorVisits = getVisitsForDoctor(doctor.id).slice(0, 10);
  const doctorHospitals = getHospitalsForDoctor(doctor.id);
  const specColor = getSpecColor(doctor.specialization);
  const addr = formatAddress(doctor.address);
  const initials = doctor.name
    .replace(/^Dr\.?\s*/i, '')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="bg-card w-full max-w-md h-full overflow-y-auto shadow-2xl border-l border-border/50"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with gradient */}
        <div
          className="relative p-6 pb-8"
          style={{
            background: `linear-gradient(135deg, ${specColor}18, ${specColor}08)`,
          }}
        >
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-xl bg-background/80 backdrop-blur-sm hover:bg-muted transition-colors shadow-sm"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-start gap-4 mt-2">
            <Avatar className="w-20 h-20 shadow-xl ring-4 ring-background">
              <AvatarFallback
                className="text-xl font-bold text-white"
                style={{
                  background: `linear-gradient(135deg, ${specColor}, ${specColor}cc)`,
                }}
              >
                {initials}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 min-w-0">
              <h2 className="text-xl font-bold text-foreground">{doctor.name}</h2>
              {doctor.qualification && (
                <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-1">
                  <GraduationCap className="w-3.5 h-3.5" />
                  {doctor.qualification}
                </p>
              )}
              <Badge
                className="mt-2 text-xs px-2.5 py-0.5 font-semibold"
                style={{
                  backgroundColor: `${specColor}20`,
                  color: specColor,
                  border: 'none',
                }}
              >
                {doctor.specialization.charAt(0).toUpperCase() + doctor.specialization.slice(1)}
              </Badge>

              {doctor.rating > 0 && (
                <div className="flex items-center gap-1 mt-2">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className="w-3.5 h-3.5"
                      style={{
                        color: i < Math.round(doctor.rating) ? '#F59E0B' : '#D1D5DB',
                        fill: i < Math.round(doctor.rating) ? '#F59E0B' : 'none',
                      }}
                    />
                  ))}
                  <span className="text-xs font-semibold text-foreground ml-1">
                    {doctor.rating}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Contact Section */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Phone className="w-4 h-4 text-primary" />
              Contact
            </h3>

            {doctor.phone && (
              <a
                href={`tel:${doctor.phone}`}
                className="flex items-center gap-3 p-3 rounded-xl bg-muted/50 hover:bg-muted transition-colors group"
              >
                <div className="p-2 rounded-lg bg-green-500/10">
                  <Phone className="w-4 h-4 text-green-600" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground group-hover:text-green-600 transition-colors">
                    {doctor.phone}
                  </p>
                  <p className="text-xs text-muted-foreground">Tap to call</p>
                </div>
              </a>
            )}

            {doctor.email && (
              <a
                href={`mailto:${doctor.email}`}
                className="flex items-center gap-3 p-3 rounded-xl bg-muted/50 hover:bg-muted transition-colors group"
              >
                <div className="p-2 rounded-lg bg-blue-500/10">
                  <Mail className="w-4 h-4 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground group-hover:text-blue-600 transition-colors">
                    {doctor.email}
                  </p>
                  <p className="text-xs text-muted-foreground">Tap to email</p>
                </div>
              </a>
            )}
          </div>

          <Separator />

          {/* Address & Map Section */}
          {addr && (
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <MapPin className="w-4 h-4 text-primary" />
                Location
              </h3>

              <div className="p-3 rounded-xl bg-muted/50">
                <p className="text-sm text-foreground">{addr}</p>
              </div>

              {/* Map embed */}
              {doctor.latitude && doctor.longitude && (
                <div className="rounded-xl overflow-hidden border border-border/50 shadow-sm">
                  <iframe
                    src={`https://maps.google.com/maps?q=${doctor.latitude},${doctor.longitude}&z=15&output=embed`}
                    width="100%"
                    height="200"
                    style={{ border: 0 }}
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    title={`${doctor.name} location`}
                  />
                </div>
              )}

              {doctor.latitude && doctor.longitude && (
                <a
                  href={getDirectionsUrl(doctor.latitude, doctor.longitude, doctor.name)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-primary/10 text-primary font-semibold text-sm hover:bg-primary/20 transition-colors"
                >
                  <Navigation className="w-4 h-4" />
                  Get Directions
                </a>
              )}
            </div>
          )}

          <Separator />

          {/* Consultation Fees */}
          {(doctor.consultationFees.initial || doctor.consultationFees.followup) && (
            <>
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <IndianRupee className="w-4 h-4 text-primary" />
                  Consultation Fees
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  {doctor.consultationFees.initial && (
                    <div className="p-3 rounded-xl bg-muted/50 text-center">
                      <p className="text-lg font-bold text-foreground">
                        ₹{doctor.consultationFees.initial}
                      </p>
                      <p className="text-xs text-muted-foreground">Initial Visit</p>
                    </div>
                  )}
                  {doctor.consultationFees.followup && (
                    <div className="p-3 rounded-xl bg-muted/50 text-center">
                      <p className="text-lg font-bold text-foreground">
                        ₹{doctor.consultationFees.followup}
                      </p>
                      <p className="text-xs text-muted-foreground">Follow-up</p>
                    </div>
                  )}
                </div>
              </div>
              <Separator />
            </>
          )}

          {/* Working Hours */}
          {Object.keys(doctor.workingHours).length > 0 && (
            <>
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <Clock className="w-4 h-4 text-primary" />
                  Working Hours
                </h3>
                <div className="p-3 rounded-xl bg-muted/50">
                  <WorkingHoursGrid hours={doctor.workingHours} />
                </div>
              </div>
              <Separator />
            </>
          )}

          {/* Hospitals */}
          {doctorHospitals.length > 0 && (
            <>
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-primary" />
                  Hospitals & Clinics
                </h3>
                <div className="space-y-2">
                  {doctorHospitals.map((dh) => (
                    <div
                      key={dh.id}
                      className="flex items-center gap-3 p-3 rounded-xl bg-muted/50"
                    >
                      <div className="p-2 rounded-lg bg-purple-500/10">
                        <Building2 className="w-4 h-4 text-purple-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-foreground">
                          {dh.hospital?.name || 'Unknown Hospital'}
                        </p>
                        {dh.department && (
                          <p className="text-xs text-muted-foreground">{dh.department}</p>
                        )}
                      </div>
                      {dh.isPrimary && (
                        <Badge variant="secondary" className="text-[10px]">
                          Primary
                        </Badge>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              <Separator />
            </>
          )}

          {/* Visit History */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary" />
              Visit History ({doctorVisits.length})
            </h3>

            {doctorVisits.length > 0 ? (
              <div className="space-y-2">
                {doctorVisits.map((visit) => (
                  <div
                    key={visit.id}
                    className="flex items-start gap-3 p-3 rounded-xl bg-muted/50"
                  >
                    <div className="p-2 rounded-lg bg-primary/10">
                      <Calendar className="w-4 h-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold text-foreground">
                          {visit.reason || visit.diagnosis || 'Consultation'}
                        </p>
                        <Badge
                          variant="secondary"
                          className="text-[10px] ml-2 flex-shrink-0"
                        >
                          {visit.status}
                        </Badge>
                      </div>
                      {visit.profileName && (
                        <p className="text-xs text-primary font-medium mt-0.5">
                          {visit.profileName}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {format(new Date(visit.visitDate), 'MMM d, yyyy')}
                      </p>
                      {visit.diagnosis && visit.reason && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Dx: {visit.diagnosis}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 text-center rounded-xl bg-muted/50">
                <Stethoscope className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No visits recorded yet</p>
              </div>
            )}
          </div>

          {/* Bio */}
          {doctor.bio && (
            <>
              <Separator />
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-foreground">About</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{doctor.bio}</p>
              </div>
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
