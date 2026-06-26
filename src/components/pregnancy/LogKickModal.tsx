import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { usePregnancyStore } from '@/lib/store';
import { Footprints, Play, Square, Save } from 'lucide-react';
import { format } from 'date-fns';

interface LogKickModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function LogKickModal({ isOpen, onClose }: LogKickModalProps) {
  const { addKickCount } = usePregnancyStore();
  
  const [isCounting, setIsCounting] = useState(false);
  const [kickCount, setKickCount] = useState(0);
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isCounting) {
      interval = setInterval(() => {
        setElapsedSeconds(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isCounting]);

  const handleStart = () => {
    setStartTime(new Date());
    setKickCount(0);
    setElapsedSeconds(0);
    setIsCounting(true);
  };

  const handleStop = () => {
    setIsCounting(false);
  };

  const handleRegisterKick = () => {
    if (isCounting) {
      setKickCount(prev => prev + 1);
    }
  };

  const handleSave = async () => {
    if (!startTime || kickCount === 0) {
      onClose();
      return;
    }
    
    setIsSubmitting(true);
    try {
      await addKickCount({
        id: crypto.randomUUID(),
        date: format(startTime, 'yyyy-MM-dd'),
        startTime: startTime.toISOString(),
        endTime: new Date().toISOString(),
        count: kickCount
      });
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
      setIsCounting(false);
      setKickCount(0);
      setElapsedSeconds(0);
      setStartTime(null);
    }
  };

  const formatTime = (totalSeconds: number) => {
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Reset state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setIsCounting(false);
      setKickCount(0);
      setElapsedSeconds(0);
      setStartTime(null);
    }
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#F59E0B]">
            <Footprints className="w-5 h-5" />
            Kick Counter
          </DialogTitle>
          <DialogDescription>
            Count baby kicks for a specific period of time. Recommended to count 10 kicks in under 2 hours.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center justify-center py-8 space-y-6">
          <div className="text-center">
            <p className="text-6xl font-bold text-foreground mb-2">{kickCount}</p>
            <p className="text-sm text-muted-foreground font-mono bg-muted px-3 py-1 rounded-full">
              {formatTime(elapsedSeconds)}
            </p>
          </div>

          {!isCounting && !startTime ? (
            <Button size="lg" onClick={handleStart} className="w-full max-w-[200px] gap-2 bg-[#F59E0B] hover:bg-[#D97706] text-white">
              <Play className="w-4 h-4 fill-current" /> Start Counting
            </Button>
          ) : (
            <div className="space-y-4 w-full flex flex-col items-center">
              <Button 
                size="lg" 
                onClick={handleRegisterKick} 
                disabled={!isCounting}
                className="w-48 h-48 rounded-full border-4 border-[#F59E0B]/30 bg-[#F59E0B]/10 hover:bg-[#F59E0B]/20 text-[#F59E0B] flex flex-col gap-2 shadow-inner"
              >
                <Footprints className="w-12 h-12" />
                <span className="font-bold text-xl">Register Kick</span>
              </Button>
              
              <div className="flex gap-4 mt-6">
                {isCounting ? (
                  <Button variant="outline" onClick={handleStop} className="w-32 gap-2 border-red-200 text-red-600 hover:bg-red-50">
                    <Square className="w-4 h-4 fill-current" /> Stop
                  </Button>
                ) : (
                  <Button variant="outline" onClick={() => setIsCounting(true)} className="w-32 gap-2">
                    <Play className="w-4 h-4 fill-current" /> Resume
                  </Button>
                )}
                
                <Button onClick={handleSave} disabled={isSubmitting || isCounting || kickCount === 0} className="w-32 gap-2 bg-[#F59E0B] hover:bg-[#D97706] text-white">
                  <Save className="w-4 h-4" /> Save
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
