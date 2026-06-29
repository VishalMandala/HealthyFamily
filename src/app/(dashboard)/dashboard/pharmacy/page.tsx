'use client';

import React, { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Package, CheckCircle, Clock, Pill } from 'lucide-react';
import { RatingDialog } from '@/components/dashboard/RatingDialog';
import { toast } from 'sonner';

type PharmacyOrder = {
  id: string;
  pharmacy_id: string;
  patient_profile_id: string;
  status: string;
  billing_amount: number | null;
  pharmacist_notes: string | null;
  created_at: string;
  pharmacies: {
    name: string;
    address: string;
  };
  patient_profiles: {
    first_name: string;
    last_name: string;
  };
};

export default function PatientPharmacyPage() {
  const supabase = createClient();
  const [orders, setOrders] = useState<PharmacyOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrders();

    const channel = supabase
      .channel('patient_orders')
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
    if (!userData.user) return;

    // Fetch orders for family members
    const { data: familyProfiles } = await supabase
      .from('patient_profiles')
      .select('id')
      .in('family_id', (
         await supabase.from('family_members').select('family_id').eq('user_id', userData.user.id)
      ).data?.map(f => f.family_id) || []);

    const profileIds = familyProfiles?.map(p => p.id) || [];
    
    if (profileIds.length > 0) {
      const { data, error } = await supabase
        .from('pharmacy_orders')
        .select(`
          id, status, billing_amount, pharmacist_notes, created_at,
          pharmacies (name, address),
          patient_profiles (first_name, last_name)
        `)
        .in('patient_profile_id', profileIds)
        .order('created_at', { ascending: false });
        
      if (data) {
        setOrders(data as any);
      }
    }
    setLoading(false);
  }

  const handleUpdateStatus = async (orderId: string, newStatus: string) => {
    const { error } = await supabase
      .from('pharmacy_orders')
      .update({ status: newStatus })
      .eq('id', orderId);

    if (error) {
      toast.error('Failed to update status');
    } else {
      toast.success(`Order marked as ${newStatus.replace(/_/g, ' ')}`);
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
    <div className="space-y-6 max-w-5xl mx-auto p-4 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Pill className="w-8 h-8 text-primary" />
          Pharmacy Orders
        </h1>
        <p className="text-muted-foreground mt-1">Track prescriptions sent to pharmacies by your doctors.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {orders.map((order) => (
          <Card key={order.id} className="flex flex-col relative overflow-hidden border-border hover:shadow-md transition-all">
            <div className={`absolute top-0 inset-x-0 h-1 bg-gradient-to-r 
              ${order.status === 'pending_patient_approval' ? 'from-amber-400 to-amber-600' : 
                order.status === 'processing' ? 'from-blue-400 to-blue-600' : 
                order.status === 'ready_for_pickup' ? 'from-emerald-400 to-emerald-600' : 
                order.status === 'completed' ? 'from-slate-400 to-slate-600' :
                'from-red-400 to-red-600'}`} 
            />
            
            <CardHeader className="pb-3">
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-lg">
                    {order.patient_profiles?.first_name} {order.patient_profiles?.last_name}
                  </CardTitle>
                  <CardDescription>
                    {order.pharmacies?.name} - {order.pharmacies?.address}
                  </CardDescription>
                </div>
                <Badge variant={
                  order.status === 'pending_patient_approval' ? 'outline' : 
                  order.status === 'ready_for_pickup' ? 'default' : 'secondary'
                }>
                  {order.status.replace(/_/g, ' ').toUpperCase()}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="flex-1 space-y-4">
              <div className="text-sm bg-muted/30 p-3 rounded-lg whitespace-pre-wrap">
                {order.pharmacist_notes}
              </div>
              {order.billing_amount && (
                <div className="p-3 bg-primary/5 text-primary rounded-lg flex items-center justify-between">
                  <span className="font-medium">Total Bill:</span>
                  <span className="font-bold text-lg flex items-center">
                    ₹{order.billing_amount}
                  </span>
                </div>
              )}
            </CardContent>
            <CardFooter className="pt-0 flex gap-2">
              {order.status === 'pending_patient_approval' && (
                <>
                  <Button 
                    className="flex-1"
                    onClick={() => handleUpdateStatus(order.id, 'sent_to_pharmacy')}
                  >
                    Approve Order
                  </Button>
                  <Button 
                    variant="destructive"
                    className="flex-1"
                    onClick={() => handleUpdateStatus(order.id, 'cancelled')}
                  >
                    Cancel
                  </Button>
                </>
              )}

              {order.status === 'ready_for_pickup' && (
                <Button 
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
                  onClick={() => handleUpdateStatus(order.id, 'completed')}
                >
                  <CheckCircle className="w-4 h-4 mr-2" /> Mark as Collected
                </Button>
              )}
              {order.status === 'completed' && order.pharmacy_id && (
                <div className="w-full">
                  <RatingDialog
                    entityType="pharmacy"
                    entityId={order.pharmacy_id}
                    patientProfileId={order.patient_profile_id}
                    entityName={order.pharmacies?.name || 'the Pharmacy'}
                    trigger={<Button variant="outline" className="w-full text-amber-600 border-amber-200 hover:bg-amber-50">Rate this Pharmacy</Button>}
                  />
                </div>
              )}
            </CardFooter>
          </Card>
        ))}

        {orders.length === 0 && (
          <div className="col-span-full py-12 flex flex-col items-center justify-center text-center bg-muted/20 border border-dashed rounded-2xl">
            <Package className="w-12 h-12 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium text-foreground">No Pharmacy Orders</h3>
            <p className="text-muted-foreground text-sm max-w-sm mt-1">
              When doctors route prescriptions to a pharmacy, they will appear here for your approval.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
