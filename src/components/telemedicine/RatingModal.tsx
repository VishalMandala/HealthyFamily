'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, X, Loader2, Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { submitRating } from '@/app/actions/ratings';
import { useProfileStore } from '@/lib/store';

interface RatingModalProps {
  isOpen: boolean;
  onClose: () => void;
  entityType: 'doctor' | 'pharmacy';
  entityId: string;
  entityName: string;
}

export function RatingModal({ isOpen, onClose, entityType, entityId, entityName }: RatingModalProps) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [review, setReview] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const { profiles } = useProfileStore();
  const activeProfile = profiles[0];

  const handleSubmit = async () => {
    if (rating === 0) {
      toast.error('Please select a star rating.');
      return;
    }
    if (!activeProfile) {
      toast.error('No active profile found.');
      return;
    }

    setIsSubmitting(true);
    try {
      await submitRating({
        patientProfileId: activeProfile.id,
        entityType,
        doctorId: entityType === 'doctor' ? entityId : undefined,
        pharmacyId: entityType === 'pharmacy' ? entityId : undefined,
        rating,
        reviewText: review
      });
      
      toast.success('Thank you for your feedback!');
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit rating.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-card w-full max-w-md rounded-2xl shadow-xl border border-border/50 overflow-hidden"
        >
          <div className="p-6">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-xl font-bold">Rate your experience</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  How was your experience with {entityName}?
                </p>
              </div>
              <button onClick={onClose} className="p-2 bg-muted rounded-full hover:bg-muted/80 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col items-center justify-center py-6 space-y-4">
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(star)}
                    className="p-1 transition-transform hover:scale-110 active:scale-95"
                  >
                    <Star
                      className={`w-10 h-10 ${
                        (hoverRating || rating) >= star
                          ? 'fill-amber-400 text-amber-400'
                          : 'fill-muted text-muted-foreground'
                      } transition-colors duration-200`}
                    />
                  </button>
                ))}
              </div>
              <span className="text-sm font-medium text-muted-foreground">
                {rating === 1 && "Poor"}
                {rating === 2 && "Fair"}
                {rating === 3 && "Good"}
                {rating === 4 && "Very Good"}
                {rating === 5 && "Excellent!"}
                {rating === 0 && "Select a rating"}
              </span>
            </div>

            <div className="space-y-3 mt-2">
              <label className="text-sm font-medium">Leave a review (optional)</label>
              <Textarea
                placeholder="Share more about your experience..."
                value={review}
                onChange={(e) => setReview(e.target.value)}
                className="resize-none h-24 bg-muted/50"
              />
            </div>

            <div className="mt-8 flex gap-3">
              <Button variant="outline" className="flex-1" onClick={onClose} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button className="flex-1 gap-2" onClick={handleSubmit} disabled={isSubmitting || rating === 0}>
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Heart className="w-4 h-4" />
                )}
                Submit Rating
              </Button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
