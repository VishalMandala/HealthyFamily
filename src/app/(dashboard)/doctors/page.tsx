'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, Variants } from 'framer-motion';
import {
  Stethoscope, Search, Plus, MapPin, Phone, Mail,
  Star, Clock, Filter, X, ChevronRight, Building2,
  Navigation,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDoctorStore, useFamilyStore, useVisitStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { formatAddress } from '@/lib/google-maps';
import type { DoctorProfile, DoctorSpecialization } from '@/lib/types';
import { DoctorDetailSheet } from '@/components/doctors/DoctorDetailSheet';
import { DoctorMap } from '@/components/doctors/DoctorMap';

// ── Animation Variants ──────────────────────────────────────

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.06 } },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } },
};

// ── Specialization Data ─────────────────────────────────────

const SPECIALIZATIONS: { value: DoctorSpecialization; label: string; color: string }[] = [
  { value: 'general', label: 'General', color: '#2563EB' },
  { value: 'pediatrics', label: 'Pediatrics', color: '#EC4899' },
  { value: 'cardiology', label: 'Cardiology', color: '#EF4444' },
  { value: 'dermatology', label: 'Dermatology', color: '#F59E0B' },
  { value: 'orthopedics', label: 'Orthopedics', color: '#14B8A6' },
  { value: 'gynecology', label: 'Gynecology', color: '#A855F7' },
  { value: 'neurology', label: 'Neurology', color: '#6366F1' },
  { value: 'ophthalmology', label: 'Ophthalmology', color: '#06B6D4' },
  { value: 'ent', label: 'ENT', color: '#84CC16' },
  { value: 'psychiatry', label: 'Psychiatry', color: '#8B5CF6' },
  { value: 'dentistry', label: 'Dentistry', color: '#0EA5E9' },
  { value: 'pulmonology', label: 'Pulmonology', color: '#10B981' },
  { value: 'gastroenterology', label: 'Gastro', color: '#F97316' },
  { value: 'endocrinology', label: 'Endocrinology', color: '#E11D48' },
  { value: 'nephrology', label: 'Nephrology', color: '#7C3AED' },
  { value: 'urology', label: 'Urology', color: '#059669' },
  { value: 'oncology', label: 'Oncology', color: '#DC2626' },
  { value: 'other', label: 'Other', color: '#64748B' },
];

function getSpecColor(spec: DoctorSpecialization): string {
  return SPECIALIZATIONS.find((s) => s.value === spec)?.color || '#64748B';
}

function getSpecLabel(spec: DoctorSpecialization): string {
  return SPECIALIZATIONS.find((s) => s.value === spec)?.label || spec;
}

// ── Add Doctor Modal ────────────────────────────────────────

function AddDoctorForm({
  onClose,
  onSave,
  onAddCustom,
}: {
  onClose: () => void;
  onSave: (doctorId: string) => void;
  onAddCustom: (doctor: Partial<DoctorProfile>) => Promise<void>;
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState<'search' | 'custom'>('search');
  
  // Custom doctor state
  const [customName, setCustomName] = useState('');
  const [customSpec, setCustomSpec] = useState<DoctorSpecialization>('general');
  const [customQual, setCustomQual] = useState('');
  const [customPhone, setCustomPhone] = useState('');
  const [customCity, setCustomCity] = useState('');
  const [saving, setSaving] = useState(false);

  const { doctors: linkedDoctors } = useDoctorStore();

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const { searchPlatformDoctors } = await import('@/app/actions/platformDoctors');
        const data = await searchPlatformDoctors(query);
        setResults(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [query]);

  const handleLink = async (doctorId: string) => {
    onSave(doctorId);
  };

  const handleAddCustom = async () => {
    if (!customName) return;
    setSaving(true);
    await onAddCustom({
      name: customName,
      specialization: customSpec,
      qualification: customQual,
      phone: customPhone,
      address: { city: customCity },
    });
    setSaving(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-card rounded-3xl shadow-2xl border border-border/50 w-full max-w-lg max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-6 border-b border-border/50 shrink-0">
          <div>
            <h2 className="text-lg font-bold text-foreground">
              {view === 'search' ? 'Add Doctor' : 'Add Custom Doctor'}
            </h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              {view === 'search' 
                ? 'Search and link a registered doctor to your family'
                : 'Manually add a doctor not registered on the platform'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-muted transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {view === 'search' ? (
          <>
            <div className="p-6 shrink-0 border-b border-border/50 bg-muted/20">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by doctor name or specialization..."
              className="pl-9 bg-background"
              autoFocus
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {loading ? (
            <div className="text-center py-8 text-muted-foreground text-sm">Searching directory...</div>
          ) : results.length > 0 ? (
            results.map(doc => {
              const isLinked = linkedDoctors.some(d => d.id === doc.id);
              const catColor = getSpecColor(doc.specialization as any);
              
              return (
                <div key={doc.id} className="flex items-center gap-4 p-4 rounded-2xl border border-border/50 hover:bg-muted/30 transition-colors">
                  <div className="w-12 h-12 rounded-full bg-muted overflow-hidden flex-shrink-0 flex items-center justify-center border border-border/50">
                    {doc.avatar_url ? (
                      <img src={doc.avatar_url} alt={doc.name} className="w-full h-full object-cover" />
                    ) : (
                      <Stethoscope className="w-6 h-6 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-semibold text-foreground truncate">{doc.name}</h4>
                    <p className="text-xs text-muted-foreground truncate">{doc.qualification || doc.specialization}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="secondary" className="text-[10px]" style={{ color: catColor, backgroundColor: `${catColor}15` }}>
                        {doc.specialization}
                      </Badge>
                      {(doc.city || doc.state) && (
                        <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                          <MapPin className="w-3 h-3" /> {doc.city}{doc.city && doc.state ? ', ' : ''}{doc.state}
                        </span>
                      )}
                    </div>
                  </div>
                  {isLinked ? (
                    <Button disabled variant="outline" size="sm" className="shrink-0 h-8 text-xs">Linked</Button>
                  ) : (
                    <Button onClick={() => handleLink(doc.id)} size="sm" className="shrink-0 h-8 text-xs gap-1.5">
                      <Plus className="w-3.5 h-3.5" /> Link
                    </Button>
                  )}
                </div>
              );
            })
          ) : (
            <div className="text-center py-12 px-4">
              <Building2 className="w-10 h-10 text-muted-foreground/50 mx-auto mb-3" />
              <p className="text-sm font-medium text-foreground">No registered doctors found</p>
              <p className="text-xs text-muted-foreground mt-1 mb-6">
                Try adjusting your search terms, or manually add your doctor to your private family records.
              </p>
              <Button onClick={() => setView('custom')} className="gap-2 bg-primary/10 text-primary hover:bg-primary/20" variant="secondary">
                <Plus className="w-4 h-4" /> Add Custom Doctor
              </Button>
            </div>
          )}
        </div>
          </>
        ) : (
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Doctor Name <span className="text-destructive">*</span></label>
              <Input placeholder="Dr. Jane Doe" value={customName} onChange={e => setCustomName(e.target.value)} />
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Specialization</label>
              <Select 
                value={customSpec}
                onValueChange={(val) => setCustomSpec(val as DoctorSpecialization)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select Specialization">
                    {(val: any) => {
                      if (!val) return null;
                      const s = SPECIALIZATIONS.find(s => s.value === val);
                      return s ? s.label : null;
                    }}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {SPECIALIZATIONS.map(s => (
                    <SelectItem key={s.value} value={s.value}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Qualification (Optional)</label>
              <Input placeholder="MD, MBBS, etc." value={customQual} onChange={e => setCustomQual(e.target.value)} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Phone (Optional)</label>
                <Input placeholder="+1 234 567 890" value={customPhone} onChange={e => setCustomPhone(e.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">City (Optional)</label>
                <Input placeholder="New York" value={customCity} onChange={e => setCustomCity(e.target.value)} />
              </div>
            </div>

            <div className="pt-4 flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setView('search')} disabled={saving}>
                Back to Search
              </Button>
              <Button className="flex-1" onClick={handleAddCustom} disabled={!customName || saving}>
                {saving ? 'Saving...' : 'Save Custom Doctor'}
              </Button>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

// ── Doctor Card ─────────────────────────────────────────────

function DoctorCard({
  doctor,
  visitCount,
  onClick,
}: {
  doctor: DoctorProfile;
  visitCount: number;
  onClick: () => void;
}) {
  const specColor = getSpecColor(doctor.specialization);
  const initials = doctor.name
    .replace(/^Dr\.?\s*/i, '')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
  const addr = formatAddress(doctor.address);

  return (
    <motion.div variants={itemVariants} whileHover={{ y: -3 }} transition={{ duration: 0.2 }}>
      <Card
        className="border-border/50 bg-card/60 backdrop-blur-xl shadow-lg hover:shadow-xl transition-all cursor-pointer group overflow-hidden"
        onClick={onClick}
      >
        {/* Top accent bar */}
        <div className="h-1" style={{ backgroundColor: specColor }} />

        <CardContent className="p-5">
          <div className="flex items-start gap-4">
            <Avatar className="w-14 h-14 flex-shrink-0 shadow-md ring-2 ring-background">
              <AvatarFallback
                className="text-sm font-bold text-white"
                style={{ background: `linear-gradient(135deg, ${specColor}, ${specColor}cc)` }}
              >
                {initials}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                    {doctor.name}
                  </h3>
                  {doctor.qualification && (
                    <p className="text-xs text-muted-foreground mt-0.5">{doctor.qualification}</p>
                  )}
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 mt-1" />
              </div>

              <Badge
                className="mt-2 text-[10px] px-2 py-0.5 font-semibold"
                style={{
                  backgroundColor: `${specColor}15`,
                  color: specColor,
                  border: 'none',
                }}
              >
                {getSpecLabel(doctor.specialization)}
              </Badge>

              {/* Contact info */}
              <div className="mt-3 space-y-1.5">
                {doctor.phone && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Phone className="w-3 h-3 flex-shrink-0" />
                    <span className="truncate">{doctor.phone}</span>
                  </div>
                )}
                {addr && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <MapPin className="w-3 h-3 flex-shrink-0" />
                    <span className="truncate">{addr}</span>
                  </div>
                )}
              </div>

              {/* Footer stats */}
              <div className="flex items-center gap-3 mt-3 pt-3 border-t border-border/50">
                {doctor.rating > 0 && (
                  <div className="flex items-center gap-1 text-xs">
                    <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                    <span className="font-semibold text-foreground">{doctor.rating}</span>
                  </div>
                )}
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="w-3 h-3" />
                  <span>
                    {visitCount} visit{visitCount !== 1 ? 's' : ''}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ── Main Page ───────────────────────────────────────────────

export default function DoctorsPage() {
  const { doctors, linkDoctorToFamily, addCustomDoctor } = useDoctorStore();
  const { visits } = useVisitStore();
  const { family } = useFamilyStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpec, setSelectedSpec] = useState<DoctorSpecialization | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState<DoctorProfile | null>(null);
  const [showMap, setShowMap] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="space-y-6">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="border-border/50 bg-card/50">
              <CardContent className="p-5">
                <div className="space-y-3 animate-pulse">
                  <div className="flex gap-4">
                    <div className="w-14 h-14 rounded-full bg-muted" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-muted rounded w-32" />
                      <div className="h-3 bg-muted rounded w-20" />
                    </div>
                  </div>
                  <div className="h-3 bg-muted rounded w-full" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  // Filter logic
  let filtered = doctors;
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    filtered = filtered.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.specialization.toLowerCase().includes(q) ||
        d.qualification?.toLowerCase().includes(q) ||
        d.address.city?.toLowerCase().includes(q)
    );
  }
  if (selectedSpec) {
    filtered = filtered.filter((d) => d.specialization === selectedSpec);
  }

  // Visit counts per doctor
  const visitCountMap = new Map<string, number>();
  visits.forEach((v) => {
    if (v.doctorId) {
      visitCountMap.set(v.doctorId, (visitCountMap.get(v.doctorId) || 0) + 1);
    }
  });

  // Doctors with geo-coordinates for map
  const mappableDoctors = filtered.filter((d) => d.latitude && d.longitude);

  const handleAddDoctor = async (doctorId: string) => {
    if (!family) return;
    await linkDoctorToFamily(doctorId);
    setShowAddModal(false);
  };

  const handleAddCustomDoctor = async (doctorData: Partial<DoctorProfile>) => {
    await addCustomDoctor(doctorData);
    setShowAddModal(false);
  };

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-6 pb-12">
      {/* Header */}
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Stethoscope className="w-6 h-6 text-primary" />
            My Doctors
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {doctors.length} doctor{doctors.length !== 1 ? 's' : ''} in your family directory
          </p>
        </div>
        <div className="flex gap-2">
          {mappableDoctors.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowMap(!showMap)}
              className="gap-1.5"
            >
              <Navigation className="w-4 h-4" />
              {showMap ? 'Hide Map' : 'Show Map'}
            </Button>
          )}
          <Button size="sm" onClick={() => setShowAddModal(true)} className="gap-1.5">
            <Plus className="w-4 h-4" />
            Add Doctor
          </Button>
        </div>
      </motion.div>

      {/* Search & Filters */}
      <motion.div variants={itemVariants} className="space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search doctors by name, specialization, or city..."
            className="pl-10 bg-card/60 backdrop-blur-sm"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-muted"
            >
              <X className="w-3.5 h-3.5 text-muted-foreground" />
            </button>
          )}
        </div>

        {/* Specialization filters */}
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 no-scrollbar">
          <button
            onClick={() => setSelectedSpec(null)}
            className={cn(
              'flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-all',
              !selectedSpec
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-muted text-muted-foreground hover:text-foreground'
            )}
          >
            All
          </button>
          {SPECIALIZATIONS.slice(0, 10).map((s) => (
            <button
              key={s.value}
              onClick={() => setSelectedSpec(selectedSpec === s.value ? null : s.value)}
              className={cn(
                'flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-all',
                selectedSpec === s.value
                  ? 'text-white shadow-sm'
                  : 'bg-muted text-muted-foreground hover:text-foreground'
              )}
              style={
                selectedSpec === s.value
                  ? { backgroundColor: s.color }
                  : undefined
              }
            >
              {s.label}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Google Maps */}
      {showMap && mappableDoctors.length > 0 && (
        <motion.div
          variants={itemVariants}
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
        >
          <Card className="border-border/50 bg-card/60 backdrop-blur-xl shadow-lg overflow-hidden">
            <CardContent className="p-0">
              <DoctorMap
                doctors={mappableDoctors}
                onDoctorClick={(d) => setSelectedDoctor(d)}
                height="350px"
              />
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Doctor Grid */}
      {filtered.length > 0 ? (
        <motion.div variants={containerVariants} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((doctor) => (
            <DoctorCard
              key={doctor.id}
              doctor={doctor}
              visitCount={visitCountMap.get(doctor.id) || 0}
              onClick={() => setSelectedDoctor(doctor)}
            />
          ))}
        </motion.div>
      ) : (
        <motion.div variants={itemVariants}>
          <Card className="border-border/50 bg-card/60 backdrop-blur-xl">
            <CardContent className="py-16 text-center">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <Stethoscope className="w-8 h-8 text-primary" />
              </div>
              <h3 className="text-lg font-bold text-foreground mb-1">
                {doctors.length === 0 ? 'No Doctors Yet' : 'No Results'}
              </h3>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                {doctors.length === 0
                  ? "Add your family's doctors to keep their details organized and track visits."
                  : 'Try adjusting your search or filters.'}
              </p>
              {doctors.length === 0 && (
                <Button size="sm" className="mt-4 gap-1.5" onClick={() => setShowAddModal(true)}>
                  <Plus className="w-4 h-4" />
                  Add Your First Doctor
                </Button>
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Add Doctor Modal */}
      {showAddModal && (
        <AddDoctorForm 
          onClose={() => setShowAddModal(false)} 
          onSave={handleAddDoctor} 
          onAddCustom={handleAddCustomDoctor}
        />
      )}

      {/* Doctor Detail Sheet */}
      {selectedDoctor && (
        <DoctorDetailSheet
          doctor={selectedDoctor}
          onClose={() => setSelectedDoctor(null)}
        />
      )}
    </motion.div>
  );
}
