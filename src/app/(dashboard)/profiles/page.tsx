'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import {
  Plus, Activity, AlertCircle, Calendar, 
  MoreHorizontal, Pill, X, Users, UserPlus, Copy
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DateSelector } from '@/components/ui/date-selector';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useProfileStore, useFamilyStore, useMedicationStore, useAppointmentStore } from '@/lib/store';
import { cn, formatProfileName } from '@/lib/utils';
import { differenceInYears } from 'date-fns';

const avatarColors = ['#171717', '#2563EB', '#059669', '#D97706', '#7C3AED', '#DB2777'];
import { useRouter } from 'next/navigation';
import { grantConsent } from '@/app/actions/consent';
import { useAuthStore } from '@/lib/store';

export default function ProfilesPage() {
  const router = useRouter();
  const { profiles, addProfile } = useProfileStore();
  const { family } = useFamilyStore();
  const { getMedicationsForProfile } = useMedicationStore();
  const { getAppointmentsForProfile } = useAppointmentStore();
  const { user } = useAuthStore();
  const [mounted, setMounted] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [hasConsent, setHasConsent] = useState(false);
  const [newProfile, setNewProfile] = useState({
    firstName: '',
    lastName: '',
    middleName: '',
    dateOfBirth: '',
    gender: 'other',
    bloodGroup: 'O+',
    phone: '',
    email: '',
  });
  const [joinCode, setJoinCode] = useState('');
  const [isJoining, setIsJoining] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProfile.firstName || !newProfile.lastName || !newProfile.dateOfBirth) return;
    if (profiles.length > 0 && !hasConsent) return;

    const age = differenceInYears(new Date(), new Date(newProfile.dateOfBirth));
    if (age >= 18) {
      alert("Privacy Compliance: Individuals 18 or older must be invited using the 'Invite Family Member' code so they can manage their own account and explicitly grant you access.");
      return;
    }

    setIsAdding(false);

    // Auto-create family if user doesn't have one yet
    let targetFamilyId = family?.id;
    if (!targetFamilyId) {
      await useFamilyStore.getState().createFamily('My Family', 'Automatically created family');
      targetFamilyId = useFamilyStore.getState().family?.id;
    }

    if (!targetFamilyId) {
      console.error("Failed to acquire a family context for the profile");
      return;
    }
    
    const profileId = await addProfile({
      firstName: newProfile.firstName || '',
      lastName: newProfile.lastName || '',
      middleName: newProfile.middleName || '',
      phone: newProfile.phone || '',
      email: newProfile.email || undefined,
      dateOfBirth: newProfile.dateOfBirth,
      gender: newProfile.gender as any,
      bloodGroup: newProfile.bloodGroup as any,
      familyId: targetFamilyId,
      parentalConsentVerifiedAt: new Date().toISOString(),
      guardianUserId: user?.id,
      conditions: [],
      allergies: [],
      surgeries: [],
      medicalHistory: [],
      emergencyContacts: [],
      level: 1,
      xp: 0
    });

    if (profileId && user?.id) {
      // Grant Tier 0 compliance consents
      await grantConsent(profileId, user.id, 'clinical_care');
      await grantConsent(profileId, user.id, 'ai_processing');
    }

    setNewProfile({ firstName: '', lastName: '', middleName: '', dateOfBirth: '', gender: 'other', bloodGroup: 'O+', phone: '', email: '' });
    setHasConsent(false);
  };

  const handleJoin = async () => {
    if (!joinCode) return;
    setIsJoining(true);
    try {
      await useFamilyStore.getState().joinFamily(joinCode);
      setShowInvite(false);
      setJoinCode('');
      window.location.reload(); // Refresh to load new family data
    } catch (e: any) {
      alert(e.message);
    } finally {
      setIsJoining(false);
    }
  };

  if (!mounted) {
    return (
      <div className="flex flex-col gap-6">
        <div className="h-8 w-48 bg-muted rounded animate-pulse" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="h-40 bg-muted/30 animate-pulse border-border/40" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8 pb-12 max-w-7xl mx-auto">
      {/* ── Professional Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-5">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground flex items-center gap-2">
            <Users className="w-5 h-5 text-muted-foreground" />
            Family Profiles
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Manage health records, medications, and appointments for your family.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button 
            variant="outline"
            size="sm"
            className="h-8 text-xs font-medium px-3 shadow-none rounded-md"
            onClick={() => {
              setShowInvite(!showInvite);
              setIsAdding(false);
            }}
          >
            <UserPlus className="w-3.5 h-3.5 mr-1.5" />
            Invite Family Member
          </Button>
          <Button 
            variant="default"
            size="sm"
            className="h-8 text-xs font-medium px-3 shadow-none rounded-md"
            onClick={() => {
              setIsAdding(true);
              setShowInvite(false);
            }}
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            Create Managed Profile
          </Button>
        </div>
      </div>

      {/* ── Invite Member Display ── */}
      <AnimatePresence>
        {showInvite && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <Card className="border border-primary/20 bg-primary/5 shadow-sm rounded-lg mb-4">
              <div className="p-4 sm:p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-foreground">Invite a Family Member</h3>
                    <p className="text-xs text-muted-foreground">Share this code with your spouse, parent, or independent child so they can join your family group.</p>
                  </div>
                  <button onClick={() => setShowInvite(false)} className="text-muted-foreground hover:text-foreground shrink-0">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                
                <div className="flex flex-col sm:flex-row sm:items-center gap-6">
                  {family?.inviteCode ? (
                    <div className="flex items-center gap-3 bg-background p-3 rounded-md border border-border w-fit">
                      <span className="font-mono font-bold text-lg tracking-widest text-primary">{family.inviteCode}</span>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="h-7 px-2"
                        onClick={() => navigator.clipboard.writeText(family.inviteCode)}
                      >
                        <Copy className="w-3 h-3 mr-1" /> Copy
                      </Button>
                    </div>
                  ) : (
                    <div className="text-sm text-muted-foreground max-w-xs">
                      Create a primary profile first to generate your own family invite code.
                    </div>
                  )}

                  <div className="hidden sm:block w-px h-12 bg-border"></div>
                  
                  <div className="flex-1 space-y-2">
                    <h4 className="text-xs font-semibold text-foreground">Have an invite code? Join a family</h4>
                    <div className="flex gap-2 max-w-sm">
                      <Input 
                        placeholder="Enter 6-digit code" 
                        className="h-9 font-mono uppercase text-sm" 
                        value={joinCode} 
                        onChange={(e) => setJoinCode(e.target.value.toUpperCase())} 
                      />
                      <Button 
                        className="h-9" 
                        onClick={handleJoin} 
                        disabled={isJoining || !joinCode}
                      >
                        {isJoining ? 'Joining...' : 'Join'}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Add Member Form (Compact) ── */}
      <AnimatePresence>
        {isAdding && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <Card className="border border-border/60 bg-card/50 backdrop-blur-sm shadow-sm rounded-lg mb-4">
              <div className="p-4 sm:p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold text-foreground">
                    {profiles.length === 0 ? 'Complete Your Primary Profile' : 'Add Managed Profile (Dependent)'}
                  </h3>
                  {profiles.length > 0 && (
                    <button onClick={() => setIsAdding(false)} className="text-muted-foreground hover:text-foreground">
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                
                <form onSubmit={handleAddSubmit} className="space-y-4">
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground">First Name</label>
                      <Input 
                        placeholder="John" 
                        value={newProfile.firstName}
                        onChange={e => setNewProfile({...newProfile, firstName: e.target.value})}
                        required
                        className="h-8 text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground">Last Name</label>
                      <Input 
                        placeholder="Doe" 
                        value={newProfile.lastName}
                        onChange={e => setNewProfile({...newProfile, lastName: e.target.value})}
                        required
                        className="h-8 text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground">Middle Name</label>
                      <Input 
                        placeholder="Optional" 
                        value={newProfile.middleName}
                        onChange={e => setNewProfile({...newProfile, middleName: e.target.value})}
                        className="h-8 text-sm"
                      />
                    </div>

                    <div className="space-y-1.5 sm:col-span-2 lg:col-span-1">
                      <label className="text-xs font-medium text-foreground">Date of Birth</label>
                      <DateSelector 
                        value={newProfile.dateOfBirth} 
                        onChange={(v) => setNewProfile({...newProfile, dateOfBirth: v})} 
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground">Gender</label>
                      <Select 
                        value={newProfile.gender}
                        onValueChange={val => setNewProfile({...newProfile, gender: val || 'other'})}
                      >
                        <SelectTrigger className="h-8 text-sm">
                          <SelectValue placeholder="Select gender" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="male">Male</SelectItem>
                          <SelectItem value="female">Female</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground">Email (Optional)</label>
                      <Input 
                        type="email"
                        placeholder="email@example.com" 
                        value={newProfile.email}
                        onChange={e => setNewProfile({...newProfile, email: e.target.value})}
                        className="h-8 text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground">Phone Number</label>
                      <Input 
                        placeholder="+91..." 
                        value={newProfile.phone}
                        onChange={e => setNewProfile({...newProfile, phone: e.target.value})}
                        className="h-8 text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground">Blood Group</label>
                      <Select 
                        value={newProfile.bloodGroup}
                        onValueChange={val => setNewProfile({...newProfile, bloodGroup: val || 'O+'})}
                      >
                        <SelectTrigger className="h-8 text-sm">
                          <SelectValue placeholder="Select blood group" />
                        </SelectTrigger>
                        <SelectContent>
                          {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map(bg => (
                            <SelectItem key={bg} value={bg}>{bg}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  {profiles.length > 0 && (
                    <div className="flex items-start gap-2 pt-2 pb-1">
                      <input 
                        type="checkbox" 
                        id="consent-checkbox"
                        className="mt-1 w-4 h-4 rounded border-border"
                        checked={hasConsent}
                        onChange={(e) => setHasConsent(e.target.checked)}
                        required
                      />
                      <label htmlFor="consent-checkbox" className="text-xs text-muted-foreground leading-tight">
                        <strong className="text-foreground">DPDP Act Compliance:</strong> By checking this, I legally attest that I am the verified parent or guardian of this minor. I grant explicit consent for their health data to be stored for clinical care and AI-assisted insights. This consent is recorded in the permanent audit ledger and can be withdrawn at any time.
                      </label>
                    </div>
                  )}

                  <div className="flex justify-end pt-2">
                    <Button type="submit" size="sm" className="h-8 text-xs px-4" disabled={profiles.length > 0 && !hasConsent}>
                      {profiles.length === 0 ? 'Save Primary Profile' : 'Create Managed Profile'}
                    </Button>
                  </div>
                </form>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Profiles Grid ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {profiles.map((profile, idx) => {
          const age = differenceInYears(new Date(), new Date(profile.dateOfBirth));
          const meds = getMedicationsForProfile(profile.id);
          const apts = getAppointmentsForProfile(profile.id).filter(a => a.status === 'upcoming');
          const initials = formatProfileName(profile).split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
          const color = avatarColors[idx % avatarColors.length];
          const activeConditions = profile.conditions.filter(c => c.status === 'active');

          return (
            <Card 
              key={profile.id} 
              onClick={() => router.push(`/profiles/${profile.id}`)}
              className="group relative border border-border/50 bg-card hover:border-border/80 transition-all duration-200 shadow-sm hover:shadow-md flex flex-col rounded-lg h-full cursor-pointer"
            >
              <div className="p-4 flex-1">
                {/* Header: Avatar, Info, Actions */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar className="w-10 h-10 border border-border/50 shadow-sm">
                      <AvatarFallback className="text-xs font-semibold text-white" style={{ backgroundColor: color }}>
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="text-sm font-semibold text-foreground leading-none">{formatProfileName(profile)}</h3>
                      <div className="flex items-center gap-1.5 mt-1.5 text-[11px] text-muted-foreground font-medium">
                        <span>{age} yrs</span>
                        <span className="w-[3px] h-[3px] rounded-full bg-border" />
                        <span className="capitalize">{profile.gender}</span>
                        <span className="w-[3px] h-[3px] rounded-full bg-border" />
                        <span className="text-red-500 font-semibold">{profile.bloodGroup}</span>
                      </div>
                    </div>
                  </div>
                  
                  <button className="text-muted-foreground hover:text-foreground p-1 rounded-md hover:bg-muted transition-colors opacity-0 group-hover:opacity-100">
                    <MoreHorizontal className="w-4 h-4" />
                  </button>
                </div>

                {/* Status Badges */}
                <div className="mt-4 space-y-2">
                  {activeConditions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {activeConditions.map((c) => (
                        <Badge key={c.id} variant="secondary" className="px-1.5 py-0 text-[10px] font-medium bg-secondary text-secondary-foreground border-border/50 rounded-sm">
                          <Activity className="w-3 h-3 mr-1" />
                          {c.name}
                        </Badge>
                      ))}
                    </div>
                  )}

                  {profile.allergies.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {profile.allergies.map((a) => (
                        <Badge key={a.id} variant="outline" className="px-1.5 py-0 text-[10px] font-medium text-red-600 dark:text-red-400 border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 rounded-sm">
                          <AlertCircle className="w-3 h-3 mr-1" />
                          {a.name}
                        </Badge>
                      ))}
                    </div>
                  )}
                  
                  {activeConditions.length === 0 && profile.allergies.length === 0 && (
                    <p className="text-[11px] text-muted-foreground">No active conditions recorded.</p>
                  )}
                </div>
              </div>

              {/* Minimal Footer Stats */}
              <div className="px-4 py-3 border-t border-border/40 bg-muted/10 flex items-center justify-between">
                <div className="flex gap-4">
                  <Link href="/medications" className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors">
                    <Pill className="w-3.5 h-3.5" />
                    <span>{meds.length} Meds</span>
                  </Link>
                  <Link href="/appointments" className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{apts.length} Appts</span>
                  </Link>
                </div>
                <div className="text-[11px] font-medium text-primary hover:underline">
                  View full
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
