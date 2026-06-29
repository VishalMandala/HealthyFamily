'use client';

import React, { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Package, CheckCircle, Clock, AlertCircle, Inbox, FileText, Bell, Star, Truck } from 'lucide-react';
import { toast } from 'sonner';
import { usePushNotifications } from '@/hooks/usePushNotifications';

type PharmacyOrder = {
  id: string;
  patient_profile_id: string;
  status: string;
  billing_amount: number | null;
  pharmacist_notes: string | null;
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
  const { isSupported, isSubscribed, subscribeToPush, loading: pushLoading } = usePushNotifications();

  useEffect(() => {
    fetchOrders();

    // Subscribe to realtime updates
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
    // Assuming RLS policy restricts this to the staff's assigned pharmacy
    const { data, error } = await supabase
      .from('pharmacy_orders')
      .select(`
        id, status, billing_amount, pharmacist_notes, created_at, patient_profile_id,
        patient_profiles (first_name, last_name, family_id)
      `)
      .order('created_at', { ascending: false });
      
    if (data) {
      setOrders(data as any);
    }
    // Get the staff's pharmacy_id
    const { data: userData } = await supabase.auth.getUser();
    if (userData?.user) {
      const { data: staffData } = await supabase
        .from('pharmacy_staff')
        .select('pharmacy_id')
        .eq('user_id', userData.user.id)
        .single();
        
      if (staffData?.pharmacy_id) {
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
    const { error } = await supabase
      .from('pharmacy_orders')
      .update({ status: newStatus })
      .eq('id', orderId);

    if (error) {
      toast.error('Failed to update status');
    } else {
      toast.success(`Order marked as ${newStatus.replace(/_/g, ' ')}`);
      fetchOrders();
      
      // Trigger push notification if familyId is provided
      if (familyId) {
        let title = 'Prescription Update';
        let body = `Your prescription status is now ${newStatus.replace(/_/g, ' ')}`;
        
        if (newStatus === 'processing') {
          title = 'Prescription Processing';
          body = `The pharmacy is now processing ${patientName}'s prescription.`;
        } else if (newStatus === 'ready_for_pickup') {
          title = 'Prescription Ready!';
          body = `${patientName}'s prescription is ready for pickup!`;
        } else if (newStatus === 'completed') {
          title = 'Prescription Collected';
          body = `${patientName}'s prescription has been marked as collected.`;
        } else if (newStatus === 'out_for_delivery') {
          title = 'Prescription Out for Delivery';
          body = `${patientName}'s prescription is out for delivery!`;
        } else if (newStatus === 'delivered') {
          title = 'Prescription Delivered';
          body = `${patientName}'s prescription has been delivered.`;
        }
        
        fetch('/api/push/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            familyId,
            title,
            body,
            url: '/dashboard/prescriptions'
          })
        }).catch(console.error);
      }
    }
  };

  const handleUpdateBilling = async (orderId: string) => {
    const amount = prompt("Enter total billing amount:");
    if (!amount || isNaN(Number(amount))) return;
    
    const { error } = await supabase
      .from('pharmacy_orders')
      .update({ billing_amount: Number(amount) })
      .eq('id', orderId);

    if (error) {
      toast.error('Failed to update billing amount');
    } else {
      toast.success('Billing amount updated');
      fetchOrders();
    }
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
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Incoming Prescriptions</h1>
            {totalRatings > 0 && (
              <div className="flex items-center text-sm font-medium text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                <Star className="w-3.5 h-3.5 mr-1 fill-amber-500 text-amber-500" />
                {averageRating} <span className="text-muted-foreground ml-1 font-normal">({totalRatings} reviews)</span>
              </div>
            )}
          </div>
          <p className="text-muted-foreground mt-1">Manage prescription orders sent directly from doctors.</p>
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

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {orders.map((order) => (
          <Card key={order.id} className="flex flex-col relative overflow-hidden border-border/50 hover:shadow-md transition-all">
            <div className={`absolute top-0 inset-x-0 h-1 bg-gradient-to-r 
              ${order.status === 'processing' ? 'from-amber-400 to-amber-600' : 
                order.status === 'ready_for_pickup' ? 'from-emerald-400 to-emerald-600' : 
                order.status === 'out_for_delivery' ? 'from-purple-400 to-purple-600' :
                order.status === 'delivered' ? 'from-blue-400 to-blue-600' :
                order.status === 'completed' ? 'from-blue-400 to-blue-600' :
                'from-slate-400 to-slate-600'}`} 
            />
            
            <CardHeader className="pb-3">
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-lg">
                    {order.patient_profiles?.first_name} {order.patient_profiles?.last_name}
                  </CardTitle>
                  <CardDescription>
                    {new Date(order.created_at).toLocaleString()}
                  </CardDescription>
                </div>
                <Badge variant={
                  order.status === 'processing' ? 'default' : 
                  order.status === 'ready_for_pickup' ? 'secondary' : 
                  order.status === 'out_for_delivery' ? 'default' : 'outline'
                }>
                  {order.status.replace(/_/g, ' ').toUpperCase()}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="flex-1 space-y-4">
              <div className="p-3 bg-muted/30 rounded-lg flex items-center justify-between">
                <span className="text-sm font-medium">Bill Amount:</span>
                <span className="font-bold">
                  {order.billing_amount ? `₹${order.billing_amount}` : 'Not set'}
                </span>
              </div>
              
              {order.pharmacist_notes && (
                <div className="p-3 bg-blue-50/50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-300 rounded-lg text-sm flex items-start gap-2 border border-blue-100 dark:border-blue-800">
                  <FileText className="w-4 h-4 mt-0.5 shrink-0" />
                  <p>{order.pharmacist_notes}</p>
                </div>
              )}
            </CardContent>
            <CardFooter className="pt-0 flex flex-wrap gap-2">
              {order.status === 'sent_to_pharmacy' && (
                <Button 
                  size="sm" 
                  className="w-full bg-amber-600 hover:bg-amber-700 text-white"
                  onClick={() => handleUpdateStatus(order.id, 'processing', order.patient_profiles?.family_id, order.patient_profiles?.first_name)}
                >
                  <Clock className="w-4 h-4 mr-2" /> Start Processing
                </Button>
              )}
              
              {order.status === 'processing' && (
                <div className="flex flex-col w-full gap-2">
                  <Button 
                    size="sm" 
                    variant="outline"
                    className="w-full"
                    onClick={() => handleUpdateBilling(order.id)}
                  >
                    Set Bill
                  </Button>
                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                      onClick={() => handleUpdateStatus(order.id, 'ready_for_pickup', order.patient_profiles?.family_id, order.patient_profiles?.first_name)}
                    >
                      <Package className="w-4 h-4 mr-2" /> Mark Ready
                    </Button>
                    <Button 
                      size="sm" 
                      className="flex-1 bg-purple-600 hover:bg-purple-700 text-white"
                      onClick={() => handleUpdateStatus(order.id, 'out_for_delivery', order.patient_profiles?.family_id, order.patient_profiles?.first_name)}
                    >
                      <Truck className="w-4 h-4 mr-2" /> Out for Delivery
                    </Button>
                  </div>
                </div>
              )}

              {order.status === 'ready_for_pickup' && (
                <Button 
                  size="sm" 
                  className="w-full"
                  onClick={() => handleUpdateStatus(order.id, 'completed', order.patient_profiles?.family_id, order.patient_profiles?.first_name)}
                >
                  <CheckCircle className="w-4 h-4 mr-2" /> Confirm Collected
                </Button>
              )}

              {order.status === 'out_for_delivery' && (
                <Button 
                  size="sm" 
                  className="w-full"
                  onClick={() => handleUpdateStatus(order.id, 'delivered', order.patient_profiles?.family_id, order.patient_profiles?.first_name)}
                >
                  <CheckCircle className="w-4 h-4 mr-2" /> Mark Delivered
                </Button>
              )}
            </CardFooter>
          </Card>
        ))}

        {orders.length === 0 && (
          <div className="col-span-full py-12 flex flex-col items-center justify-center text-center bg-muted/20 border border-dashed rounded-2xl">
            <Inbox className="w-12 h-12 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium text-foreground">No orders yet</h3>
            <p className="text-muted-foreground text-sm max-w-sm mt-1">
              When doctors route prescriptions to your pharmacy, they will appear here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
