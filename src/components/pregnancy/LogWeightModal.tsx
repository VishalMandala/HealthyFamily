import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { usePregnancyStore } from '@/lib/store';
import { Scale } from 'lucide-react';
import { format } from 'date-fns';

interface LogWeightModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function LogWeightModal({ isOpen, onClose }: LogWeightModalProps) {
  const { addWeightEntry } = usePregnancyStore();
  
  const [weight, setWeight] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setWeight('');
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!weight) return;
    
    setIsSubmitting(true);
    try {
      await addWeightEntry({
        id: crypto.randomUUID(),
        date: format(new Date(), 'yyyy-MM-dd'),
        weight: parseFloat(weight),
        unit: 'kg'
      });
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[350px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#EC4899]">
            <Scale className="w-5 h-5" />
            Log Weight
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="weight">Current Weight (kg)</Label>
            <Input
              id="weight"
              type="number"
              step="0.1"
              required
              autoFocus
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder="e.g. 65.5"
            />
          </div>

          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} className="bg-[#EC4899] hover:bg-[#DB2777]">
              {isSubmitting ? 'Saving...' : 'Save Record'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
