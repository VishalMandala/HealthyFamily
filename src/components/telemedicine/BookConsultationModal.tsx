'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, Clock, Video, Loader2, CheckCircle2, ChevronRight, Stethoscope, CreditCard, QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useFamilyStore, useProfileStore } from '@/lib/store';
import { formatProfileName } from '@/lib/utils';
import { bookVirtualAppointment } from '@/app/actions/telemedicine';
import { getGlobalDoctors } from '@/app/actions/doctors';
import { toast } from 'sonner';

export function BookConsultationModal({
  onClose,
  onSuccess
}: {
  onClose: () => void;
  onSuccess: (appointment: any) => void;
}) {
  const { family } = useFamilyStore();
  const { profiles } = useProfileStore();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  
  // Data
  const [doctors, setDoctors] = useState<any[]>([]);
  
  // Form State
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);
  const [selectedProfileId, setSelectedProfileId] = useState<string>('');
  const [date, setDate] = useState<string>('');
  const [time, setTime] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  
  // Payment State
  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'upi'>('razorpay');
  const [utrNumber, setUtrNumber] = useState('');

  useEffect(() => {
    loadDoctors();
  }, []);

  const loadDoctors = async () => {
    try {
      const docs = await getGlobalDoctors();
      // Only show verified doctors who support virtual consults (for now, all of them)
      setDoctors(docs || []);
      
      if (profiles?.[0]) {
        setSelectedProfileId(profiles[0].id);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load doctors');
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentAndBook = async () => {
    if (paymentMethod === 'upi') {
      if (!utrNumber || utrNumber.length < 12) {
        toast.error('Please enter a valid 12-digit UTR number');
        return;
      }
      return processBooking('manual_verification_required', 'direct_upi', utrNumber);
    } else {
      // Razorpay Flow
      setSubmitting(true);
      try {
        const orderRes = await fetch('/api/razorpay/create-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount: 500 })
        });
        if (!orderRes.ok) {
          const errData = await orderRes.json();
          toast.error(errData.error || 'Failed to initialize payment gateway.');
          setSubmitting(false);
          return;
        }
        
        const order = await orderRes.json();

        const options = {
          key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '',
          amount: order.amount,
          currency: order.currency,
          name: 'HealthyFamily',
          description: 'Telemedicine Consultation',
          order_id: order.id,
          handler: async function (response: any) {

            const verifyRes = await fetch('/api/razorpay/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(response)
            });
            const verify = await verifyRes.json();
            if (verify.success) {
              processBooking('paid', 'razorpay', response.razorpay_payment_id);
            } else {
              toast.error('Payment verification failed');
              setSubmitting(false);
            }
          },
          prefill: {
            name: profiles?.[0] ? formatProfileName(profiles[0]) : '',
            email: '',
          },
          theme: { color: '#0f172a' }
        };

        const rzp = new (window as any).Razorpay(options);
        rzp.open();
        
        rzp.on('payment.failed', function () {
           setSubmitting(false);
           toast.error('Payment cancelled or failed');
        });
      } catch (err) {
        toast.error('Failed to initiate payment');
        setSubmitting(false);
      }
    }
  };

  const processBooking = async (status: string, method: string, paymentId: string) => {
    setSubmitting(true);
    try {
      const dateTimeStr = `${date}T${time}:00`;
      const startDateTime = new Date(dateTimeStr);
      const endDateTime = new Date(startDateTime.getTime() + 30 * 60000);

      const appointment = await bookVirtualAppointment({
        profileId: selectedProfileId,
        doctorId: selectedDoctor.id,
        doctorName: selectedDoctor.name,
        dateTime: startDateTime.toISOString(),
        endTime: endDateTime.toISOString(),
        reason: reason,
        paymentStatus: status,
        paymentMethod: method,
        paymentId: paymentId,
        amount: 500
      });

      setStep(5); // Success step
      setTimeout(() => {
        onSuccess(appointment);
      }, 2000);
    } catch (error) {
      toast.error('Failed to book appointment');
      setSubmitting(false);
    }
  };

  // Generate some available time slots
  const timeSlots = [
    '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '14:00', '14:30', '15:00', '15:30', '16:00', '16:30'
  ];

  // Load Razorpay script dynamically
  useEffect(() => {
    if (!document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]')) {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      document.head.appendChild(script);
    }
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-card rounded-3xl shadow-2xl border border-border/50 w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between p-6 border-b border-border/50 bg-muted/20">
          <div>
            <h2 className="text-xl font-bold text-foreground">Book Virtual Consultation</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              {step === 1 && "Select a specialist"}
              {step === 2 && "Choose date and time"}
              {step === 3 && "Add details"}
              {step === 4 && "Complete Payment"}
              {step === 5 && "Booking confirmed"}
            </p>
          </div>
          {step !== 5 && (
            <button
              onClick={onClose}
              aria-label="Cancel"
              className="p-2 rounded-xl hover:bg-muted transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
              <p className="text-muted-foreground">Loading available doctors...</p>
            </div>
          ) : step === 1 ? (
            <div className="space-y-4">
              {doctors.map(doc => (
                <div 
                  key={doc.id}
                  onClick={() => {
                    setSelectedDoctor(doc);
                    setStep(2);
                  }}
                  className="flex items-center gap-4 p-4 rounded-2xl border border-border/50 hover:border-primary/50 hover:bg-primary/5 cursor-pointer transition-all group"
                >
                  <Avatar className="w-12 h-12">
                    <AvatarFallback className="bg-primary/10 text-primary font-bold">
                      {doc.name.substring(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <h4 className="font-semibold text-foreground group-hover:text-primary transition-colors">{doc.name}</h4>
                    <p className="text-xs text-muted-foreground">{doc.specialization} • {doc.rating} ⭐</p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
              ))}
            </div>
          ) : step === 2 ? (
            <div className="space-y-6">
              <div className="flex items-center gap-4 p-4 rounded-xl bg-muted/50">
                <Avatar className="w-10 h-10">
                  <AvatarFallback className="bg-primary/10 text-primary font-bold">
                    {selectedDoctor.name.substring(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h4 className="font-semibold text-sm text-foreground">{selectedDoctor.name}</h4>
                  <p className="text-xs text-muted-foreground">{selectedDoctor.specialization}</p>
                </div>
                <Button variant="ghost" size="sm" className="ml-auto text-xs h-7" onClick={() => setStep(1)}>
                  Change
                </Button>
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Select Date</label>
                <Input 
                  type="date" 
                  min={new Date().toISOString().split('T')[0]}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full"
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Select Time</label>
                <div className="grid grid-cols-3 gap-2">
                  {timeSlots.map(t => (
                    <button
                      key={t}
                      onClick={() => setTime(t)}
                      className={`p-2 rounded-lg text-sm border transition-all ${
                        time === t 
                          ? 'border-primary bg-primary/10 text-primary font-medium' 
                          : 'border-border/50 hover:border-border text-foreground hover:bg-muted'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <Button 
                className="w-full mt-4" 
                disabled={!date || !time}
                onClick={() => setStep(3)}
              >
                Continue
              </Button>
            </div>
          ) : step === 3 ? (
            <div className="space-y-6">
              <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 flex flex-col gap-2">
                <div className="flex items-center gap-2 text-sm text-foreground">
                  <Calendar className="w-4 h-4 text-primary" /> 
                  <span className="font-medium">{date}</span>
                  <span className="text-muted-foreground mx-1">at</span>
                  <Clock className="w-4 h-4 text-primary" />
                  <span className="font-medium">{time}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-foreground">
                  <Video className="w-4 h-4 text-primary" />
                  <span>Virtual Consultation with <span className="font-medium">{selectedDoctor.name}</span></span>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Who is this for?</label>
                <select 
                  className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={selectedProfileId}
                  onChange={(e) => setSelectedProfileId(e.target.value)}
                >
                  <option value="">Select family member</option>
                  {profiles?.map(profile => (
                    <option key={profile.id} value={profile.id}>
                      {formatProfileName(profile)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Reason for consultation</label>
                <Textarea 
                  placeholder="Describe your symptoms or reason for the visit..."
                  className="resize-none h-24"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </div>

              <div className="flex gap-3 mt-4">
                <Button variant="outline" className="flex-1" onClick={() => setStep(2)}>
                  Back
                </Button>
                <Button 
                  className="flex-1" 
                  onClick={() => setStep(4)}
                  disabled={!selectedProfileId || !reason}
                >
                  Proceed to Payment
                </Button>
              </div>
            </div>
          ) : step === 4 ? (
            <div className="space-y-6">
              <div className="bg-muted/30 border border-border/50 rounded-xl p-4 flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Consultation Fee</p>
                  <h3 className="text-2xl font-bold text-foreground">₹500</h3>
                </div>
                <Badge variant="secondary" className="bg-primary/10 text-primary border-none">
                  Virtual Visit
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setPaymentMethod('razorpay')}
                  className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${paymentMethod === 'razorpay' ? 'border-primary bg-primary/5 ring-1 ring-primary/20' : 'border-border/50 hover:bg-muted/50'}`}
                >
                  <CreditCard className={`w-6 h-6 ${paymentMethod === 'razorpay' ? 'text-primary' : 'text-muted-foreground'}`} />
                  <span className={`text-sm font-medium ${paymentMethod === 'razorpay' ? 'text-primary' : 'text-foreground'}`}>Pay Online</span>
                </button>
                <button
                  onClick={() => setPaymentMethod('upi')}
                  className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${paymentMethod === 'upi' ? 'border-primary bg-primary/5 ring-1 ring-primary/20' : 'border-border/50 hover:bg-muted/50'}`}
                >
                  <QrCode className={`w-6 h-6 ${paymentMethod === 'upi' ? 'text-primary' : 'text-muted-foreground'}`} />
                  <span className={`text-sm font-medium ${paymentMethod === 'upi' ? 'text-primary' : 'text-foreground'}`}>Direct UPI (0% Fee)</span>
                </button>
              </div>

              {paymentMethod === 'upi' && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="space-y-4 pt-4 border-t border-border/50">
                  <div className="bg-white p-4 rounded-xl w-48 h-48 mx-auto flex items-center justify-center">
                    <QRCodeSVG 
                      value={`upi://pay?pa=testmerchant@upi&pn=HealthyFamily&am=500&cu=INR&tn=Telemedicine`} 
                      size={160} 
                    />
                  </div>
                  <p className="text-xs text-center text-muted-foreground">Scan with BHIM, PhonePe, or Google Pay</p>
                  <div>
                    <label className="text-sm font-medium mb-2 block">Enter UTR / Transaction ID</label>
                    <Input 
                      placeholder="12-digit UPI Reference Number"
                      value={utrNumber}
                      onChange={(e) => setUtrNumber(e.target.value)}
                    />
                  </div>
                </motion.div>
              )}

              <div className="flex gap-3 mt-4 pt-4 border-t border-border/50">
                <Button variant="outline" className="flex-1" onClick={() => setStep(3)}>
                  Back
                </Button>
                <Button 
                  className="flex-1 gap-2" 
                  onClick={handlePaymentAndBook}
                  disabled={submitting}
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                    paymentMethod === 'upi' ? 'Submit UTR & Book' : 'Pay ₹500 & Book'
                  )}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <CheckCircle2 className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-2">Booking Confirmed!</h3>
              <p className="text-sm text-muted-foreground max-w-[250px]">
                Your virtual consultation with {selectedDoctor?.name} has been scheduled.
              </p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
