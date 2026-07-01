'use client';

import React, { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Loader2, Package, CheckCircle, Clock, Inbox, FileText, Bell, Star, Check, X, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { generatePickupPin, processInventoryDeduction } from '@/app/actions/pharmacyInventory';

type PharmacyOrder = {
  id: string;
  patient_profile_id: string;
  status: string;
  billing_amount: number | null;
  pharmacist_notes: string | null;
  is_paid: boolean;
  payment_method: string | null;
  pickup_pin: string | null;
  created_at: string;
  patient_profiles: {
    first_name: string;
    last_name: string;
    family_id?: string;
  };
};

export default function PharmacyOrdersPage() {
  const supabase = createClient();
  const [orders, setOrders] = useState<PharmacyOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [averageRating, setAverageRating] = useState(0);
  const [totalRatings, setTotalRatings] = useState(0);
  const [editingBillingId, setEditingBillingId] = useState<string | null>(null);
  const [billingAmount, setBillingAmount] = useState<string>('');
  
  // PIN Verification State
  const [verifyingOrder, setVerifyingOrder] = useState<PharmacyOrder | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [verifying, setVerifying] = useState(false);

  const { isSupported, isSubscribed, subscribeToPush, loading: pushLoading } = usePushNotifications();

  useEffect(() => {
    fetchOrders();

    const channel = supabase
      .channel('pharmacy_orders_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pharmacy_orders' }, () => {
        fetchOrders();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase]);

  async function fetchOrders() {
    const { data: userData } = await supabase.auth.getUser();
    if (userData?.user) {
      const { data: staffData } = await supabase
        .from('pharmacy_staff')
        .select('pharmacy_id')
        .eq('user_id', userData.user.id)
        .single();
        
      if (staffData?.pharmacy_id) {
        const { data, error } = await supabase
          .from('pharmacy_orders')
          .select(`
            id, status, billing_amount, pharmacist_notes, is_paid, payment_method, pickup_pin, created_at, patient_profile_id,
            patient_profiles (first_name, last_name, family_id)
          `)
          .eq('pharmacy_id', staffData.pharmacy_id)
          .order('created_at', { ascending: false });
          
        if (data) setOrders(data as any);

        const { data: ratingData } = await supabase
          .from('ratings')
          .select('rating')
          .eq('entity_type', 'pharmacy')
          .eq('pharmacy_id', staffData.pharmacy_id);
          
        if (ratingData && ratingData.length > 0) {
          setTotalRatings(ratingData.length);
          const sum = ratingData.reduce((acc, row) => acc + row.rating, 0);
          setAverageRating(Number((sum / ratingData.length).toFixed(1)));
        }
      }
    }
    setLoading(false);
  }

  const handleUpdateStatus = async (orderId: string, newStatus: string, familyId?: string, patientName?: string) => {
    let pinGenerated = false;

    // Generate PIN when marking as ready
    if (newStatus === 'ready_for_pickup') {
      const res = await generatePickupPin(orderId);
      if (!res.success) {
        toast.error('Failed to generate secure PIN');
        return;
      }
      pinGenerated = true;
    }

    const { error } = await supabase
      .from('pharmacy_orders')
      .update({ status: newStatus })
      .eq('id', orderId);

    if (error) {
      toast.error('Failed to update status');
    } else {
      toast.success(`Order marked as ${newStatus.replace(/_/g, ' ')}`);
      fetchOrders();
      
      // Send notification
      if (familyId) {
        let title = 'Prescription Update';
        let body = `Your prescription status is now ${newStatus.replace(/_/g, ' ')}`;
        
        if (newStatus === 'processing') {
          title = 'Prescription Processing';
          body = `The pharmacy is now processing ${patientName}'s prescription.`;
        } else if (newStatus === 'ready_for_pickup') {
          title = 'Prescription Ready!';
          body = `${patientName}'s prescription is ready for pickup! Check your dashboard for the Pickup PIN.`;
        } else if (newStatus === 'completed') {
          title = 'Prescription Collected';
          body = `${patientName}'s prescription has been marked as collected.`;
        }
        
        fetch('/api/push/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            familyId,
            title,
            body,
            url: '/dashboard/pharmacy'
          })
        }).catch(console.error);
      }
    }
  };

  const handleVerifyAndComplete = async () => {
    if (!verifyingOrder) return;
    
    setVerifying(true);
    
    // Verify PIN
    if (pinInput !== verifyingOrder.pickup_pin && verifyingOrder.pickup_pin !== null) {
      toast.error('Invalid PIN');
      setVerifying(false);
      return;
    }

    // Deduct Inventory
    const invRes = await processInventoryDeduction(verifyingOrder.id);
    if (invRes.success && invRes.alerts && invRes.alerts.length > 0) {
      invRes.alerts.forEach((alert: string) => toast.warning(alert, { duration: 8000 }));
    }

    // Complete Order
    await handleUpdateStatus(
      verifyingOrder.id, 
      'completed', 
      verifyingOrder.patient_profiles?.family_id, 
      verifyingOrder.patient_profiles?.first_name
    );

    setVerifyingOrder(null);
    setPinInput('');
    setVerifying(false);
  };

  const handleUpdateBilling = async (orderId: string) => {
    if (!billingAmount || isNaN(Number(billingAmount))) {
      toast.error('Please enter a valid amount');
      return;
    }
    
    const { error } = await supabase
      .from('pharmacy_orders')
      .update({ billing_amount: Number(billingAmount) })
      .eq('id', orderId);

    if (error) {
      toast.error('Failed to update billing amount');
    } else {
      toast.success('Billing amount updated');
      setEditingBillingId(null);
      setBillingAmount('');
      fetchOrders();
    }
  };

  const renderStatusTimeline = (status: string) => {
    const steps = [
      { id: 'sent_to_pharmacy', label: 'Received' },
      { id: 'processing', label: 'Processing' },
      { id: 'ready_for_pickup', label: 'Ready' },
      { id: 'completed', label: 'Collected' }
    ];

    const currentIndex = steps.findIndex(s => s.id === status);
    
    return (
      <div className="flex items-center justify-between w-full mt-2 mb-4 relative before:absolute before:inset-0 before:top-1/2 before:-translate-y-1/2 before:h-0.5 before:bg-muted before:-z-10">
        <div className="absolute top-1/2 -translate-y-1/2 left-0 h-0.5 bg-primary -z-10 transition-all duration-500" 
          style={{ width: `${Math.max(0, currentIndex / (steps.length - 1)) * 100}%` }} 
        />
        {steps.map((step, index) => {
          const isCompleted = currentIndex >= index;
          const isCurrent = currentIndex === index;
          return (
            <div key={step.id} className="flex flex-col items-center gap-1 bg-background px-1">
              <div className={`w-4 h-4 rounded-full flex items-center justify-center border-2 transition-colors ${
                isCompleted ? 'bg-primary border-primary' : 'bg-background border-muted-foreground/30'
              } ${isCurrent ? 'ring-2 ring-primary/30 ring-offset-1' : ''}`}>
                {isCompleted && <Check className="w-2.5 h-2.5 text-primary-foreground" />}
              </div>
              <span className={`text-[10px] font-medium ${isCurrent ? 'text-primary' : 'text-muted-foreground'}`}>{step.label}</span>
            </div>
          );
        })}
      </div>
    );
  };

  const container = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };
  
  const itemVariant = {
    hidden: { opacity: 0, scale: 0.95, y: 20 },
    show: { opacity: 1, scale: 1, y: 0 }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Click & Collect Orders</h1>
            {totalRatings > 0 && (
              <div className="flex items-center text-sm font-medium text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                <Star className="w-3.5 h-3.5 mr-1 fill-amber-500 text-amber-500" />
                {averageRating} <span className="text-muted-foreground ml-1 font-normal">({totalRatings} reviews)</span>
              </div>
            )}
          </div>
          <p className="text-muted-foreground mt-1">Manage Click & Collect prescriptions. Fulfill and verify via PIN.</p>
        </div>
        {isSupported && !isSubscribed && (
          <Button 
            variant="outline" 
            className="gap-2 border-indigo-200 text-indigo-700 bg-indigo-50 hover:bg-indigo-100 hover:text-indigo-800"
            onClick={subscribeToPush}
            disabled={pushLoading}
          >
            {pushLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bell className="w-4 h-4" />}
            Enable Notifications
          </Button>
        )}
      </div>

      <motion.div variants={container} initial="hidden" animate="show" className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence>
        {orders.map((order) => (
          <motion.div key={order.id} variants={itemVariant} layoutId={order.id}>
          <Card className="flex flex-col h-full relative overflow-hidden border-border/60 hover:border-primary/50 hover:shadow-lg transition-all duration-300 group">
            <div className={`absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r 
              ${order.status === 'processing' ? 'from-amber-400 to-amber-600' : 
                order.status === 'ready_for_pickup' ? 'from-emerald-400 to-emerald-600' : 
                order.status === 'completed' ? 'from-blue-400 to-blue-600' :
                'from-slate-400 to-slate-600'}`} 
            />
            
            <CardHeader className="pb-3 pt-5">
              <div className="flex justify-between items-start">
                <div className="min-w-0 flex-1">
                  <CardTitle className="text-lg leading-tight truncate">
                    {order.patient_profiles?.first_name} {order.patient_profiles?.last_name}
                  </CardTitle>
                  <CardDescription className="mt-1">
                    {new Date(order.created_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                  </CardDescription>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <Badge variant={
                    order.status === 'processing' ? 'default' : 
                    order.status === 'ready_for_pickup' ? 'secondary' : 'outline'
                  } className="shrink-0 uppercase tracking-wide text-[10px]">
                    {order.status.replace(/_/g, ' ')}
                  </Badge>
                  {order.is_paid && <Badge variant="default" className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100 text-[10px]">PAID ONLINE</Badge>}
                  {!order.is_paid && order.payment_method === 'pay_at_pickup' && <Badge variant="outline" className="text-amber-600 border-amber-200 bg-amber-50 text-[10px]">PAY AT PICKUP</Badge>}
                </div>
              </div>
              <div className="pt-2">
                {renderStatusTimeline(order.status)}
              </div>
            </CardHeader>
            <CardContent className="flex-1 space-y-4">
              <div className="p-3 bg-muted/30 rounded-xl border border-border/50">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-muted-foreground">Bill Amount</span>
                  
                  {editingBillingId === order.id ? (
                    <div className="flex items-center gap-2">
                      <div className="relative w-24">
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">₹</span>
                        <Input 
                          autoFocus
                          className="h-8 pl-6 pr-2 text-sm" 
                          value={billingAmount}
                          onChange={(e) => setBillingAmount(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleUpdateBilling(order.id)}
                        />
                      </div>
                      <Button size="icon" variant="ghost" className="h-8 w-8 text-green-600 hover:text-green-700 hover:bg-green-100" onClick={() => handleUpdateBilling(order.id)}>
                        <Check className="w-4 h-4" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-100" onClick={() => setEditingBillingId(null)}>
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className={`font-bold text-lg ${order.billing_amount ? 'text-foreground' : 'text-muted-foreground'}`}>
                        {order.billing_amount ? `₹${order.billing_amount}` : 'Not set'}
                      </span>
                    </div>
                  )}
                </div>
              </div>
              
              {order.pharmacist_notes && (
                <div className="p-3.5 bg-blue-50/50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-300 rounded-xl text-sm flex items-start gap-2.5 border border-blue-100/50 dark:border-blue-800/50">
                  <FileText className="w-4 h-4 mt-0.5 shrink-0 text-blue-600 dark:text-blue-400" />
                  <p className="leading-relaxed">{order.pharmacist_notes}</p>
                </div>
              )}
            </CardContent>
            <CardFooter className="pt-0 pb-4 mt-auto">
              {order.status === 'sent_to_pharmacy' && (
                <Button 
                  className="w-full bg-amber-600 hover:bg-amber-700 text-white shadow-sm transition-transform active:scale-[0.98]"
                  onClick={() => handleUpdateStatus(order.id, 'processing', order.patient_profiles?.family_id, order.patient_profiles?.first_name)}
                >
                  <Clock className="w-4 h-4 mr-2" /> Start Processing
                </Button>
              )}
              
              {order.status === 'processing' && (
                <div className="flex flex-col w-full gap-3">
                  {order.billing_amount === null && editingBillingId !== order.id && (
                    <Button 
                      variant="outline"
                      className="w-full border-dashed border-primary/50 hover:bg-primary/5 text-primary"
                      onClick={() => {
                        setEditingBillingId(order.id);
                        setBillingAmount('');
                      }}
                    >
                      Set Billing Amount
                    </Button>
                  )}
                  {order.billing_amount !== null && (
                    <Button 
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-transform active:scale-[0.98]"
                      onClick={() => handleUpdateStatus(order.id, 'ready_for_pickup', order.patient_profiles?.family_id, order.patient_profiles?.first_name)}
                    >
                      <Package className="w-4 h-4 mr-2" /> Mark Ready for Pickup
                    </Button>
                  )}
                </div>
              )}

              {order.status === 'ready_for_pickup' && (
                <Button 
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-transform active:scale-[0.98]"
                  onClick={() => setVerifyingOrder(order)}
                >
                  <ShieldCheck className="w-4 h-4 mr-2" /> Verify PIN & Collect
                </Button>
              )}
            </CardFooter>
          </Card>
          </motion.div>
        ))}
        </AnimatePresence>

        {orders.length === 0 && (
          <motion.div variants={itemVariant} className="col-span-full py-16 flex flex-col items-center justify-center text-center bg-muted/10 border-2 border-dashed border-border/60 rounded-3xl">
            <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-4">
              <Inbox className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-xl font-bold text-foreground">No orders yet</h3>
            <p className="text-muted-foreground mt-2 max-w-sm">
              When doctors route prescriptions to your pharmacy, they will appear here.
            </p>
          </motion.div>
        )}
      </motion.div>

      {/* PIN Verification Modal */}
      <Dialog open={!!verifyingOrder} onOpenChange={(open) => !open && setVerifyingOrder(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Verify Collection PIN</DialogTitle>
            <DialogDescription>
              Ask the patient for the 4-digit PIN shown on their dashboard.
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex flex-col items-center justify-center py-6 space-y-4">
            {!verifyingOrder?.is_paid && verifyingOrder?.payment_method === 'pay_at_pickup' && (
              <div className="bg-amber-50 text-amber-800 px-4 py-2 rounded-lg text-sm font-medium w-full text-center border border-amber-200">
                Collect ₹{verifyingOrder.billing_amount} from the patient before handing over the medicine.
              </div>
            )}
            {verifyingOrder?.is_paid && (
              <div className="bg-emerald-50 text-emerald-800 px-4 py-2 rounded-lg text-sm font-medium w-full text-center border border-emerald-200">
                Order is prepaid online. No collection needed.
              </div>
            )}

            <Input
              type="text"
              maxLength={4}
              placeholder="0000"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
              className="text-center text-4xl tracking-[1em] font-mono h-20 w-64"
            />
          </div>

          <DialogFooter className="sm:justify-between">
            <Button variant="ghost" onClick={() => setVerifyingOrder(null)}>Cancel</Button>
            <Button 
              onClick={handleVerifyAndComplete} 
              disabled={pinInput.length !== 4 || verifying}
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              {verifying && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Verify & Complete Order
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
