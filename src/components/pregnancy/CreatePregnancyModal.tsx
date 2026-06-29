import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useProfileStore, usePregnancyStore } from '@/lib/store';
import { Baby, Calendar, AlertCircle } from 'lucide-react';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { formatProfileName } from '@/lib/utils';

interface CreatePregnancyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CreatePregnancyModal({ isOpen, onClose }: CreatePregnancyModalProps) {
  const { profiles, selectedProfileId } = useProfileStore();
  const { createPregnancy, loadForProfile } = usePregnancyStore();
  
  // Filter female profiles and ensure they are adults (>= 18)
  const femaleProfiles = profiles.filter(p => {
    const isFemale = p.gender === 'female' || p.gender === 'other';
    let isAdult = true; // If DOB is missing, we assume adult to be safe
    if (p.dateOfBirth) {
      const today = new Date();
      const dob = new Date(p.dateOfBirth);
      let age = today.getFullYear() - dob.getFullYear();
      const m = today.getMonth() - dob.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
        age--;
      }
      isAdult = age >= 18;
    }
    return isFemale && isAdult;
  });

  const [profileId, setProfileId] = useState(() => {
    if (femaleProfiles.find(p => p.id === selectedProfileId)) return selectedProfileId || '';
    if (femaleProfiles.length === 1) return femaleProfiles[0].id;
    return '';
  });
  const [dueDate, setDueDate] = useState('');
  const [lastPeriodDate, setLastPeriodDate] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      if (!profileId) throw new Error('Please select an expecting mother.');
      if (!dueDate) throw new Error('Estimated Due Date is required.');

      await createPregnancy(profileId, dueDate, lastPeriodDate || undefined);
      
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to create pregnancy profile');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#EC4899]">
            <Baby className="w-5 h-5" />
            Set Due Date
          </DialogTitle>
          <DialogDescription>
            Assign the pregnancy to a family member and set the estimated due date to unlock the dashboard.
          </DialogDescription>
        </DialogHeader>

        {femaleProfiles.length === 0 ? (
          <div className="py-8 text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4">
              <Baby className="w-6 h-6 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold">No Expecting Mothers Found</h3>
            <p className="text-sm text-muted-foreground max-w-sm mx-auto">
              To start tracking a pregnancy, you need to have a female family member (18+) added to your profiles.
            </p>
            <div className="pt-4">
              <Button onClick={() => window.location.href = '/profiles'} className="bg-[#EC4899] hover:bg-[#DB2777]">
                Go to Profiles
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 py-4">
            {error && (
              <div className="p-3 bg-destructive/10 text-destructive rounded-md flex items-center gap-2 text-sm">
                <AlertCircle className="w-4 h-4" />
                <p>{error}</p>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="profileId">Expecting Mother</Label>
              <Select value={profileId} onValueChange={(val) => setProfileId(val || '')} required>
                <SelectTrigger>
                  <SelectValue placeholder="Select family member" />
                </SelectTrigger>
                <SelectContent>
                  {femaleProfiles.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {formatProfileName(p)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="dueDate">Estimated Due Date (EDD) *</Label>
              <div className="relative">
                <Calendar className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="dueDate"
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="pl-9"
                />
              </div>
              <p className="text-xs text-muted-foreground">Standard 40-week calculation will be based on this date.</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="lastPeriodDate">Last Menstrual Period (Optional)</Label>
              <div className="relative">
                <Calendar className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="lastPeriodDate"
                  type="date"
                  value={lastPeriodDate}
                  onChange={(e) => setLastPeriodDate(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting} className="bg-[#EC4899] hover:bg-[#DB2777]">
                {isSubmitting ? 'Saving...' : 'Start Pregnancy Journey'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
