'use client';

import { use } from 'react';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getPaymentDetails, processMockPayment } from '@/app/actions/payments';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CreditCard, Loader2, CheckCircle2, ShieldCheck, ArrowRight } from 'lucide-react';
import { format } from 'date-fns';

export default function CheckoutPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id } = use(params);
  const [details, setDetails] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadDetails() {
      try {
        const res = await getPaymentDetails(id);
        if (res.success) {
          setDetails(res.details);
          if (res.details.payment_status === 'paid') {
            setSuccess(true);
          }
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load payment details');
      } finally {
        setLoading(false);
      }
    }
    loadDetails();
  }, [id]);

  const handlePayment = async () => {
    setProcessing(true);
    setError('');
    
    try {
      const res = await processMockPayment(id);
      if (res.success) {
        setSuccess(true);
      } else {
        setError(res.error || 'Payment failed');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred during payment');
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error && !details) {
    return (
      <div className="p-8 text-center">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-red-100 mb-4">
          <ShieldCheck className="h-6 w-6 text-red-600" />
        </div>
        <h2 className="text-xl font-bold text-gray-900">Unable to load checkout</h2>
        <p className="mt-2 text-gray-500">{error}</p>
        <Button onClick={() => router.back()} className="mt-6" variant="outline">Go Back</Button>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto mt-12 animate-in fade-in zoom-in duration-300">
      <Card className="border-border/50 shadow-xl overflow-hidden">
        {success ? (
          <div className="p-8 text-center">
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-6">
              <CheckCircle2 className="w-8 h-8 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Payment Successful!</h2>
            <p className="text-muted-foreground mb-8">
              Your appointment has been confirmed. A receipt has been sent to your email.
            </p>
            <Button onClick={() => router.push('/telemedicine')} className="w-full">
              Go to Appointments <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        ) : (
          <>
            <div className="bg-primary/5 p-6 border-b">
              <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                <CreditCard className="w-6 h-6 text-primary" />
                Secure Checkout
              </h2>
              <p className="text-muted-foreground mt-1">Complete your payment to confirm the booking.</p>
            </div>
            
            <CardContent className="p-6 space-y-6">
              <div className="space-y-4">
                <div className="flex justify-between items-center pb-4 border-b border-dashed">
                  <span className="text-muted-foreground font-medium">Service</span>
                  <span className="font-semibold text-right max-w-[200px] truncate">{details.title}</span>
                </div>
                <div className="flex justify-between items-center pb-4 border-b border-dashed">
                  <span className="text-muted-foreground font-medium">Provider</span>
                  <span className="font-semibold">{details.doctor_name || 'Assigned Doctor'}</span>
                </div>
                <div className="flex justify-between items-center pb-4 border-b border-dashed">
                  <span className="text-muted-foreground font-medium">Date & Time</span>
                  <span className="font-semibold">{format(new Date(details.date_time), 'MMM d, h:mm a')}</span>
                </div>
              </div>

              <div className="bg-muted/50 p-4 rounded-xl flex items-center justify-between border">
                <span className="font-bold text-lg">Total Amount</span>
                <span className="font-bold text-2xl text-primary">
                  ₹{details.amount || '500.00'}
                </span>
              </div>

              {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm font-medium">
                  {error}
                </div>
              )}
            </CardContent>

            <CardFooter className="p-6 pt-0 flex-col gap-3">
              <Button 
                onClick={handlePayment} 
                className="w-full h-12 text-lg font-bold shadow-md" 
                disabled={processing}
              >
                {processing ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Processing Securely...
                  </>
                ) : (
                  'Pay Now'
                )}
              </Button>
              <p className="text-xs text-center text-muted-foreground flex items-center justify-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> Payments are securely encrypted
              </p>
            </CardFooter>
          </>
        )}
      </Card>
    </div>
  );
}
