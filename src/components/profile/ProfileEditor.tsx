'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { X, Plus, Activity } from 'lucide-react';
import { useProfileStore } from '@/lib/store';
import { PatientProfile, Allergy, MedicalCondition } from '@/lib/types';
import { motion, AnimatePresence } from 'framer-motion';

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
  
  const [newAllergy, setNewAllergy] = useState('');
  const [newCondition, setNewCondition] = useState('');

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
      bloodGroup,
      allergies,
      conditions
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
            <Activity className="w-5 h-5 mr-2 text-primary" />
            Edit Emergency Info
          </h2>
          <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
            <X className="w-4 h-4" />
          </Button>
        </div>
        
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Blood Group */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Blood Group</label>
            <select 
              className="w-full h-10 text-sm bg-background border border-input rounded-md px-3 focus:ring-1 focus:ring-ring focus:outline-none"
              value={bloodGroup}
              onChange={(e) => setBloodGroup(e.target.value as any)}
            >
              {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-', 'unknown'].map(bg => (
                <option key={bg} value={bg}>{bg}</option>
              ))}
            </select>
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
