'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export async function generatePickupPin(orderId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) throw new Error('Not authenticated');

  const pin = Math.floor(1000 + Math.random() * 9000).toString(); // 4-digit PIN

  const { error } = await supabase
    .from('pharmacy_orders')
    .update({ pickup_pin: pin })
    .eq('id', orderId);

  if (error) {
    console.error('Error generating PIN:', error);
    return { success: false, error: 'Failed to generate PIN' };
  }

  return { success: true, pin };
}

export async function processInventoryDeduction(orderId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) throw new Error('Not authenticated');

  // Find the pharmacy_id and the related prescription items
  const { data: orderData, error: orderError } = await supabase
    .from('pharmacy_orders')
    .select('pharmacy_id, prescription_id, medication_id')
    .eq('id', orderId)
    .single();

  if (orderError || !orderData) return { success: false, error: 'Order not found' };

  let medications: string[] = [];
  
  if (orderData.prescription_id) {
    const { data: presData } = await supabase
      .from('vault_documents')
      .select('extracted_data')
      .eq('id', orderData.prescription_id)
      .single();
      
    if (presData?.extracted_data?.prescriptions) {
      medications = presData.extracted_data.prescriptions.map((p: any) => p.name || p.medication_name);
    }
  }

  if (orderData.medication_id) {
    const { data: medData } = await supabase
      .from('medications')
      .select('name')
      .eq('id', orderData.medication_id)
      .single();
    if (medData) medications.push(medData.name);
  }

  const alerts: string[] = [];

  for (const medName of medications) {
    if (!medName) continue;
    
    // Check if medication is in inventory
    const { data: invData } = await supabase
      .from('pharmacy_inventory')
      .select('id, stock_level, reorder_point')
      .eq('pharmacy_id', orderData.pharmacy_id)
      .ilike('medication_name', `%${medName}%`)
      .limit(1)
      .maybeSingle();

    if (invData) {
      const newStock = Math.max(0, invData.stock_level - 1);
      
      await supabase
        .from('pharmacy_inventory')
        .update({ stock_level: newStock })
        .eq('id', invData.id);

      if (newStock <= invData.reorder_point) {
        alerts.push(`Low stock alert for ${medName}: ${newStock} remaining.`);
      }
    }
  }

  return { success: true, alerts };
}
