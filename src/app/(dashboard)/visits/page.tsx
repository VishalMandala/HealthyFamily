'use client';

import React, { useState, useEffect } from 'react';
import { motion, Variants } from 'framer-motion';
import {
  ClipboardList, Plus, Search, X, Calendar, Stethoscope,
  ChevronDown, FileText, Pill, FlaskConical, CalendarCheck,
  ChevronRight, AlertCircle, Send,
} from 'lucide-react';
import { RatingDialog } from '@/components/dashboard/RatingDialog';
import { getActivePharmacies, forwardToPharmacy } from '@/app/actions/patientPrescriptions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { useVisitStore, useProfileStore, useDoctorStore, useFamilyStore, useAppointmentStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { format, isThisMonth, isThisYear, formatDistanceToNow } from 'date-fns';
import type { Visit, VisitStatus, PatientProfile } from '@/lib/types';
import { formatProfileName } from '@/lib/utils';

// ── Animation Variants ──────────────────────────────────────

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.06 } },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } },
};

// ── Status styling ──────────────────────────────────────────

const STATUS_STYLES: Record<VisitStatus, { color: string; bg: string; label: string }> = {
  scheduled: { color: '#2563EB', bg: '#2563EB15', label: 'Scheduled' },
  'in-progress': { color: '#F59E0B', bg: '#F59E0B15', label: 'In Progress' },
  completed: { color: '#22C55E', bg: '#22C55E15', label: 'Completed' },
  cancelled: { color: '#64748B', bg: '#64748B15', label: 'Cancelled' },
  'no-show': { color: '#EF4444', bg: '#EF444415', label: 'No Show' },
};

// ── Add Visit Modal ─────────────────────────────────────────

function AddVisitForm({
  profiles,
  onClose,
  onSave,
}: {
  profiles: PatientProfile[];
  onClose: () => void;
  onSave: (visit: any) => void;
}) {
  const { doctors } = useDoctorStore();
  const [form, setForm] = useState({
    profileId: profiles[0]?.id || '',
    doctorId: 'none',
    visitDate: new Date().toISOString().split('T')[0],
    reason: '',
    diagnosis: '',
    notes: '',
    followUpDate: '',
    status: 'completed' as VisitStatus,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.profileId) return;
    onSave({
      ...form,
      doctorId: form.doctorId === 'none' ? undefined : form.doctorId,
      followUpDate: form.followUpDate || undefined,
      prescriptionsGiven: [],
      testsOrdered: [],
    });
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
        className="bg-card rounded-3xl shadow-2xl border border-border/50 w-full max-w-lg max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-6 border-b border-border/50">
          <div>
            <h2 className="text-lg font-bold text-foreground">Log a Visit</h2>
            <p className="text-sm text-muted-foreground mt-0.5">Record a doctor visit</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-muted transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Patient <span className="text-red-500">*</span></label>
            <Select value={form.profileId} onValueChange={(v) => v && setForm({ ...form, profileId: v })} required>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a patient..." />
              </SelectTrigger>
              <SelectContent>
                {profiles.map((p) => (
                  <SelectItem key={p.id} value={p.id}>{formatProfileName(p)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Doctor</label>
            <Select value={form.doctorId} onValueChange={(v) => v && setForm({ ...form, doctorId: v })}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a doctor..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No specific doctor</SelectItem>
                {doctors.map((d) => (
                  <SelectItem key={d.id} value={d.id}>{d.name} — {d.specialization}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <label className="text-sm font-medium">Visit Date</label>
              <Input
                type="date"
                value={form.visitDate}
                onChange={(e) => setForm({ ...form, visitDate: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              <Select value={form.status} onValueChange={(v) => v && setForm({ ...form, status: v as VisitStatus })}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(STATUS_STYLES).map(([value, { label }]) => (
                    <SelectItem key={value} value={value}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Reason for Visit</label>
            <Input
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              placeholder="Fever, follow-up, annual checkup..."
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Diagnosis</label>
            <Input
              value={form.diagnosis}
              onChange={(e) => setForm({ ...form, diagnosis: e.target.value })}
              placeholder="Doctor's diagnosis"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Notes</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Additional notes..."
              rows={3}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm resize-none"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Follow-up Date</label>
            <Input
              type="date"
              value={form.followUpDate}
              onChange={(e) => setForm({ ...form, followUpDate: e.target.value })}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1">Cancel</Button>
            <Button type="submit" className="flex-1">
              <Plus className="w-4 h-4 mr-1.5" />
              Log Visit
            </Button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

// ── Forward to Pharmacy Modal ───────────────────────────────

function ForwardToPharmacyModal({
  visit,
  onClose,
  onSuccess
}: {
  visit: Visit;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [pharmacies, setPharmacies] = useState<any[]>([]);
  const [selectedPharmacy, setSelectedPharmacy] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function load() {
      const res = await getActivePharmacies();
      if (res.success) {
        setPharmacies(res.pharmacies || []);
      }
      setLoading(false);
    }
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPharmacy) return;
    setSubmitting(true);
    const res = await forwardToPharmacy({
      visitId: visit.id,
      profileId: visit.profileId,
      pharmacyId: selectedPharmacy,
    });
    setSubmitting(false);
    if (res.success) {
      // Trigger push notification to pharmacy
      fetch('/api/push/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pharmacyId: res.pharmacyId,
          title: 'New Prescription Received!',
          body: `A new prescription has been forwarded for ${res.patientName}.`,
          url: '/pharmacy-dashboard/pharmacy/orders'
        })
      }).catch(console.error);

      onSuccess();
    } else {
      alert(res.error || 'Failed to forward prescription');
    }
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
        className="bg-card rounded-3xl shadow-2xl border border-border/50 w-full max-w-md max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-6 border-b border-border/50">
          <div>
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Send className="w-5 h-5 text-primary" />
              Forward Prescription
            </h2>
            <p className="text-sm text-muted-foreground mt-0.5">Send meds to a pharmacy</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-muted transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="bg-primary/5 border border-primary/10 rounded-xl p-4 mb-4">
            <p className="text-sm font-medium text-foreground mb-2">Prescription includes:</p>
            <ul className="text-xs text-muted-foreground space-y-1 list-disc list-inside">
              {visit.prescriptionsGiven.map((rx: any, i: number) => (
                <li key={i}>{rx.name} ({rx.dosage}) - {rx.frequency}</li>
              ))}
            </ul>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Select Pharmacy <span className="text-red-500">*</span></label>
            <Select value={selectedPharmacy} onValueChange={val => setSelectedPharmacy(val || '')} required disabled={loading}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={loading ? "Loading pharmacies..." : "Select a pharmacy..."} />
              </SelectTrigger>
              <SelectContent>
                {pharmacies.map((p) => (
                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-3 pt-4">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1" disabled={submitting}>Cancel</Button>
            <Button type="submit" className="flex-1" disabled={submitting || !selectedPharmacy || pharmacies.length === 0}>
              {submitting ? 'Forwarding...' : 'Forward to Pharmacy'}
            </Button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

// ── Visit Card ──────────────────────────────────────────────

function VisitCard({ visit, expanded, onToggle, onForward }: { visit: Visit; expanded: boolean; onToggle: () => void; onForward: () => void }) {
  const statusStyle = STATUS_STYLES[visit.status] || STATUS_STYLES.completed;

  return (
    <motion.div variants={itemVariants} whileHover={{ y: -2 }}>
      <Card className="border-border/50 bg-card/60 backdrop-blur-xl shadow-lg hover:shadow-xl transition-all overflow-hidden">
        {/* Status accent */}
        <div className="h-0.5" style={{ backgroundColor: statusStyle.color }} />

        <CardContent className="p-5">
          <div className="flex items-start gap-4 cursor-pointer" onClick={onToggle}>
            {/* Date badge */}
            <div className="flex flex-col items-center justify-center w-14 h-14 rounded-2xl bg-primary/10 flex-shrink-0">
              <span className="text-lg font-bold text-primary leading-none">
                {format(new Date(visit.visitDate), 'd')}
              </span>
              <span className="text-[10px] font-semibold text-primary/70 uppercase">
                {format(new Date(visit.visitDate), 'MMM')}
              </span>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-bold text-foreground">
                    {visit.reason || visit.diagnosis || 'Doctor Visit'}
                  </h3>
                  {visit.doctor && (
                    <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                      <Stethoscope className="w-3 h-3" />
                      {visit.doctor.name}
                    </p>
                  )}
                  {visit.profileName && (
                    <p className="text-xs text-primary font-medium mt-0.5">{visit.profileName}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Badge
                    className="text-[10px] font-semibold"
                    style={{ backgroundColor: statusStyle.bg, color: statusStyle.color, border: 'none' }}
                  >
                    {statusStyle.label}
                  </Badge>
                  {visit.status === 'completed' && visit.doctorId && (
                    <RatingDialog
                      entityType="doctor"
                      entityId={visit.doctorId}
                      patientProfileId={visit.profileId}
                      entityName={visit.doctor?.name || 'the Doctor'}
                    />
                  )}
                  <ChevronDown
                    className={cn('w-4 h-4 text-muted-foreground transition-transform', expanded && 'rotate-180')}
                  />
                </div>
              </div>

              {/* Quick info pills */}
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {visit.prescriptionsGiven.length > 0 && (
                  <div className="flex items-center gap-1 text-[10px] font-medium text-purple-600 bg-purple-500/10 px-2 py-0.5 rounded-full">
                    <Pill className="w-3 h-3" />
                    {visit.prescriptionsGiven.length} med{visit.prescriptionsGiven.length > 1 ? 's' : ''}
                  </div>
                )}
                {visit.testsOrdered.length > 0 && (
                  <div className="flex items-center gap-1 text-[10px] font-medium text-teal-600 bg-teal-500/10 px-2 py-0.5 rounded-full">
                    <FlaskConical className="w-3 h-3" />
                    {visit.testsOrdered.length} test{visit.testsOrdered.length > 1 ? 's' : ''}
                  </div>
                )}
                {visit.followUpDate && (
                  <div className="flex items-center gap-1 text-[10px] font-medium text-amber-600 bg-amber-500/10 px-2 py-0.5 rounded-full">
                    <CalendarCheck className="w-3 h-3" />
                    Follow-up: {format(new Date(visit.followUpDate), 'MMM d')}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Expanded details */}
          {expanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mt-4 pt-4 border-t border-border/50 space-y-4"
            >
              {visit.diagnosis && visit.reason && (
                <div>
                  <p className="text-xs font-semibold text-muted-foreground mb-1">Diagnosis</p>
                  <p className="text-sm text-foreground">{visit.diagnosis}</p>
                </div>
              )}

              {visit.notes && (
                <div>
                  <p className="text-xs font-semibold text-muted-foreground mb-1">Notes</p>
                  <p className="text-sm text-foreground whitespace-pre-wrap">{visit.notes}</p>
                </div>
              )}

              {visit.aiSummary && (
                <div className="p-3 rounded-xl bg-primary/5 border border-primary/10">
                  <p className="text-xs font-semibold text-primary mb-1">✨ AI Summary</p>
                  <p className="text-sm text-foreground">{visit.aiSummary}</p>
                </div>
              )}

              {visit.prescriptionsGiven.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1">
                    <Pill className="w-3.5 h-3.5" /> Prescriptions
                  </p>
                  <div className="space-y-1.5">
                    {visit.prescriptionsGiven.map((rx, i) => (
                      <div key={i} className="flex items-center justify-between text-xs p-2 rounded-lg bg-muted/50">
                        <span className="font-semibold text-foreground">{rx.name}</span>
                        <span className="text-muted-foreground">{rx.dosage} · {rx.frequency} · {rx.duration}</span>
                      </div>
                    ))}
                  </div>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="w-full mt-3 gap-1.5 border-primary/20 text-primary hover:bg-primary/5"
                    onClick={(e) => {
                      e.stopPropagation();
                      onForward();
                    }}
                  >
                    <Send className="w-3.5 h-3.5" />
                    Forward to Pharmacy
                  </Button>
                </div>
              )}

              {visit.testsOrdered.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1">
                    <FlaskConical className="w-3.5 h-3.5" /> Tests Ordered
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {visit.testsOrdered.map((test, i) => (
                      <Badge key={i} variant="secondary" className="text-[10px]">
                        {test.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ── Main Page ───────────────────────────────────────────────

export default function VisitsPage() {
  const { visits, addVisit } = useVisitStore();
  const { profiles } = useProfileStore();
  const { family } = useFamilyStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [expandedVisitId, setExpandedVisitId] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [forwardingVisit, setForwardingVisit] = useState<Visit | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  if (!mounted) {
    return (
      <div className="space-y-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="border-border/50 bg-card/50">
            <CardContent className="p-5">
              <div className="space-y-3 animate-pulse">
                <div className="flex gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-muted" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-muted rounded w-48" />
                    <div className="h-3 bg-muted rounded w-32" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  // Filter visits
  let filtered = visits;
  if (selectedProfileId) {
    filtered = filtered.filter((v) => v.profileId === selectedProfileId);
  }
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    filtered = filtered.filter(
      (v) =>
        v.reason?.toLowerCase().includes(q) ||
        v.diagnosis?.toLowerCase().includes(q) ||
        v.doctor?.name.toLowerCase().includes(q) ||
        v.profileName?.toLowerCase().includes(q)
    );
  }

  // Stats
  const completedCount = visits.filter((v) => v.status === 'completed').length;
  const upcomingFollowUps = visits.filter((v) => {
    if (!v.followUpDate) return false;
    return new Date(v.followUpDate) >= new Date();
  }).length;
  const thisMonthVisits = visits.filter((v) => isThisMonth(new Date(v.visitDate))).length;

  const handleSaveVisit = async (visitData: any) => {
    await addVisit(visitData);
    setShowAddModal(false);
  };

  const avatarColors = ['#2563EB', '#14B8A6', '#EC4899', '#F59E0B', '#8B5CF6'];

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-6 pb-12">
      {/* Header */}
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-primary" />
            Visit History
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {visits.length} total visit{visits.length !== 1 ? 's' : ''} recorded
          </p>
        </div>
        <Button size="sm" onClick={() => setShowAddModal(true)} className="gap-1.5">
          <Plus className="w-4 h-4" />
          Log Visit
        </Button>
      </motion.div>

      {/* Stats row */}
      <motion.div variants={containerVariants} className="grid grid-cols-3 gap-4">
        <motion.div variants={itemVariants}>
          <Card className="border-border/50 bg-card/60 backdrop-blur-xl shadow-sm">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-foreground">{thisMonthVisits}</p>
              <p className="text-xs text-muted-foreground font-medium">This Month</p>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div variants={itemVariants}>
          <Card className="border-border/50 bg-card/60 backdrop-blur-xl shadow-sm">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-foreground">{completedCount}</p>
              <p className="text-xs text-muted-foreground font-medium">Completed</p>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div variants={itemVariants}>
          <Card className="border-border/50 bg-card/60 backdrop-blur-xl shadow-sm">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-amber-500">{upcomingFollowUps}</p>
              <p className="text-xs text-muted-foreground font-medium">Follow-ups</p>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* Search & Profile Filter */}
      <motion.div variants={itemVariants} className="space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search visits by reason, diagnosis, or doctor..."
            className="pl-10 bg-card/60 backdrop-blur-sm"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-muted">
              <X className="w-3.5 h-3.5 text-muted-foreground" />
            </button>
          )}
        </div>

        {/* Profile tabs */}
        {profiles.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            <button
              onClick={() => setSelectedProfileId(null)}
              className={cn(
                'flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-all',
                !selectedProfileId
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-muted text-muted-foreground hover:text-foreground'
              )}
            >
              All Members
            </button>
            {profiles.map((p, idx) => (
              <button
                key={p.id}
                onClick={() => setSelectedProfileId(selectedProfileId === p.id ? null : p.id)}
                className={cn(
                  'flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all',
                  selectedProfileId === p.id
                    ? 'text-white shadow-sm'
                    : 'bg-muted text-muted-foreground hover:text-foreground'
                )}
                style={selectedProfileId === p.id ? { backgroundColor: avatarColors[idx % avatarColors.length] } : undefined}
              >
                {formatProfileName(p)}
              </button>
            ))}
          </div>
        )}
      </motion.div>

      {/* Visit list */}
      {filtered.length > 0 ? (
        <motion.div variants={containerVariants} className="space-y-4">
          {filtered.map((visit) => (
            <VisitCard
              key={visit.id}
              visit={visit}
              expanded={expandedVisitId === visit.id}
              onToggle={() => setExpandedVisitId(expandedVisitId === visit.id ? null : visit.id)}
              onForward={() => setForwardingVisit(visit)}
            />
          ))}
        </motion.div>
      ) : (
        <motion.div variants={itemVariants}>
          <Card className="border-border/50 bg-card/60 backdrop-blur-xl">
            <CardContent className="py-16 text-center">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <ClipboardList className="w-8 h-8 text-primary" />
              </div>
              <h3 className="text-lg font-bold text-foreground mb-1">
                {visits.length === 0 ? 'No Visits Yet' : 'No Results'}
              </h3>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                {visits.length === 0
                  ? 'Start logging doctor visits to build a complete medical history.'
                  : 'Try adjusting your search or filters.'}
              </p>
              {visits.length === 0 && (
                <Button size="sm" className="mt-4 gap-1.5" onClick={() => setShowAddModal(true)}>
                  <Plus className="w-4 h-4" />
                  Log Your First Visit
                </Button>
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Add Visit Modal */}
      {showAddModal && (
        <AddVisitForm
          profiles={profiles}
          onClose={() => setShowAddModal(false)}
          onSave={handleSaveVisit}
        />
      )}

      {/* Forward Prescription Modal */}
      {forwardingVisit && (
        <ForwardToPharmacyModal
          visit={forwardingVisit}
          onClose={() => setForwardingVisit(null)}
          onSuccess={() => {
            setForwardingVisit(null);
            alert('Prescription forwarded successfully!');
          }}
        />
      )}
    </motion.div>
  );
}
