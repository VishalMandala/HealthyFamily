'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { X, Plus, Activity, User } from 'lucide-react';
import { useProfileStore } from '@/lib/store';
import { PatientProfile, Allergy, MedicalCondition } from '@/lib/types';
import { motion, AnimatePresence } from 'framer-motion';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface ProfileEditorProps {
  profile: PatientProfile;
  open: boolean;
  onClose: () => void;
}

export function ProfileEditor({ profile, open, onClose }: ProfileEditorProps) {
  const { updateProfile } = useProfileStore();
  
  const [bloodGroup, setBloodGroup] = useState(profile.bloodGroup);
  const [allergies, setAllergies] = useState<Allergy[]>(profile.allergies || []);
  const [conditions, setConditions] = useState<MedicalCondition[]>(profile.conditions || []);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl || '');
  
  const [firstName, setFirstName] = useState(profile.firstName || '');
  const [middleName, setMiddleName] = useState(profile.middleName || '');
  const [lastName, setLastName] = useState(profile.lastName || '');
  const [phone, setPhone] = useState(profile.phone || '');
  const [gender, setGender] = useState(profile.gender || 'unknown');
  const [dateOfBirth, setDateOfBirth] = useState(profile.dateOfBirth || '');
  
  const [newAllergy, setNewAllergy] = useState('');
  const [newCondition, setNewCondition] = useState('');

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const img = new window.Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_SIZE = 256;
          let width = img.width;
          let height = img.height;
          
          if (width > height) {
            if (width > MAX_SIZE) {
              height *= MAX_SIZE / width;
              width = MAX_SIZE;
            }
          } else {
            if (height > MAX_SIZE) {
              width *= MAX_SIZE / height;
              height = MAX_SIZE;
            }
          }
          
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const compressedBase64 = canvas.toDataURL('image/jpeg', 0.8);
            setAvatarUrl(compressedBase64);
          }
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddAllergy = () => {
    if (!newAllergy.trim()) return;
    setAllergies([...allergies, { id: crypto.randomUUID(), name: newAllergy.trim(), severity: 'moderate' }]);
    setNewAllergy('');
  };

  const handleAddCondition = () => {
    if (!newCondition.trim()) return;
    setConditions([...conditions, { id: crypto.randomUUID(), name: newCondition.trim(), status: 'active' }]);
    setNewCondition('');
  };

  const handleRemoveAllergy = (id: string) => {
    setAllergies(allergies.filter(a => a.id !== id));
  };

  const handleRemoveCondition = (id: string) => {
    setConditions(conditions.filter(c => c.id !== id));
  };

  const handleSave = async () => {
    await updateProfile(profile.id, {
      firstName,
      middleName,
      lastName,
      phone,
      gender: gender as any,
      dateOfBirth,
      bloodGroup,
      allergies,
      conditions,
      avatarUrl
    });
    onClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-card w-full max-w-lg rounded-xl shadow-lg border border-border flex flex-col max-h-[90vh]"
      >
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-lg font-semibold flex items-center">
            <User className="w-5 h-5 mr-2 text-primary" />
            Edit Profile
          </h2>
          <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
            <X className="w-4 h-4" />
          </Button>
        </div>
        
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Profile Photo */}
          <div className="space-y-3">
            <label className="text-sm font-medium">Profile Photo</label>
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full border border-border bg-muted flex items-center justify-center">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Avatar Preview" className="h-full w-full object-cover" />
                ) : (
                  <User className="h-8 w-8 text-muted-foreground" />
                )}
              </div>
              <div className="flex-1">
                <Input 
                  type="file" 
                  accept="image/*" 
                  onChange={handleImageUpload}
                  className="cursor-pointer file:cursor-pointer file:border-0 file:bg-transparent file:text-sm file:font-medium"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Upload a square image for best results.
                </p>
              </div>
            </div>
          </div>

          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">First Name</label>
              <Input value={firstName} onChange={e => setFirstName(e.target.value)} placeholder="First Name" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Middle Name</label>
              <Input value={middleName} onChange={e => setMiddleName(e.target.value)} placeholder="Middle Name (Optional)" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Last Name</label>
              <Input value={lastName} onChange={e => setLastName(e.target.value)} placeholder="Last Name" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Phone Number</label>
              <Input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+91 98765 43210" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Date of Birth</label>
              <Input type="date" value={dateOfBirth} onChange={e => setDateOfBirth(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Gender</label>
              <Select value={gender} onValueChange={(val) => setGender(val as 'male' | 'female' | 'other' | 'prefer-not-to-say')}>
                <SelectTrigger className="w-full h-10">
                  <SelectValue placeholder="Select Gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                  <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Blood Group */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Blood Group</label>
            <Select value={bloodGroup} onValueChange={(val) => setBloodGroup(val as any)}>
              <SelectTrigger className="w-full h-10">
                <SelectValue placeholder="Select Blood Group" />
              </SelectTrigger>
              <SelectContent>
                {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-', 'unknown'].map(bg => (
                  <SelectItem key={bg} value={bg}>{bg}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Allergies */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Allergies</label>
            <div className="flex gap-2">
              <Input 
                value={newAllergy}
                onChange={e => setNewAllergy(e.target.value)}
                placeholder="e.g. Penicillin, Peanuts"
                onKeyDown={e => e.key === 'Enter' && handleAddAllergy()}
              />
              <Button onClick={handleAddAllergy} variant="secondary">Add</Button>
            </div>
            <div className="flex flex-wrap gap-2 mt-2">
              <AnimatePresence>
                {allergies.map(a => (
                  <motion.div 
                    key={a.id}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="flex items-center gap-1 bg-red-50 text-red-700 dark:bg-red-950/30 border border-red-200 px-2 py-1 rounded-md text-xs font-medium"
                  >
                    {a.name}
                    <button onClick={() => handleRemoveAllergy(a.id)} className="hover:bg-red-200 rounded p-0.5 ml-1">
                      <X className="w-3 h-3" />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>

          {/* Chronic Conditions */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Chronic Conditions</label>
            <div className="flex gap-2">
              <Input 
                value={newCondition}
                onChange={e => setNewCondition(e.target.value)}
                placeholder="e.g. Asthma, Hypertension"
                onKeyDown={e => e.key === 'Enter' && handleAddCondition()}
              />
              <Button onClick={handleAddCondition} variant="secondary">Add</Button>
            </div>
            <div className="flex flex-wrap gap-2 mt-2">
              <AnimatePresence>
                {conditions.map(c => (
                  <motion.div 
                    key={c.id}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="flex items-center gap-1 bg-secondary text-secondary-foreground border border-border px-2 py-1 rounded-md text-xs font-medium"
                  >
                    {c.name}
                    <button onClick={() => handleRemoveCondition(c.id)} className="hover:bg-muted-foreground/20 rounded p-0.5 ml-1">
                      <X className="w-3 h-3" />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-border flex justify-end gap-2 bg-muted/30">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave}>Save Changes</Button>
        </div>
      </motion.div>
    </div>
  );
}
