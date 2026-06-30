'use server';

import { createClient } from '@/lib/supabase/server';
import { decryptText } from '@/lib/encryption';
import { revalidatePath } from 'next/cache';
import { sendNotification } from '@/app/actions/push';
import { awardPharmacyPoints, awardBadgeToPharmacy } from '@/app/actions/pharmacyGamification';

export async function getAuthPharmacist() {
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    throw new Error('Not authenticated');
  }

  // Find which pharmacy this user belongs to
  const { data: staff, error: staffError } = await supabase
    .from('pharmacy_staff')
    .select('pharmacy_id, role, pharmacies(name)')
    .eq('user_id', authData.user.id)
    .single();

  if (staffError || !staff) {
    throw new Error('User is not assigned to a pharmacy');
  }

  return { supabase, user: authData.user, pharmacyId: staff.pharmacy_id, pharmacyName: Array.isArray(staff.pharmacies) ? staff.pharmacies[0]?.name : (staff.pharmacies as any)?.name };
}

export async function getPharmacyOrders() {
  try {
    const { supabase, pharmacyId } = await getAuthPharmacist();

    const { data: orders, error } = await supabase
      .from('pharmacy_orders')
      .select(`
        *,
        patient_profiles:patient_profile_id (id, name, date_of_birth, gender),
        doctors:doctor_id (id, name)
      `)
      .eq('pharmacy_id', pharmacyId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    // Decrypt pharmacist notes safely
    const decryptedOrders = orders?.map(order => ({
      ...order,
      pharmacist_notes: decryptText(order.pharmacist_notes)
    })) || [];

    return { success: true, orders: decryptedOrders };
  } catch (error: any) {
    console.error('Error fetching pharmacy orders:', error);
    return { success: false, error: error.message };
  }
}

export async function updateOrderStatus(orderId: string, newStatus: string, patientProfileId: string) {
  try {
    const { supabase, pharmacyId, pharmacyName } = await getAuthPharmacist();

    const { data, error } = await supabase
      .from('pharmacy_orders')
      .update({ status: newStatus, updated_at: new Date().toISOString() })
      .eq('id', orderId)
      .eq('pharmacy_id', pharmacyId)
      .select()
      .single();

    if (error) throw error;

    // Gamification & Notifications based on status
    if (newStatus === 'ready_for_pickup') {
      // Find patient user id to notify them
      const { data: profile } = await supabase
        .from('patient_profiles')
        .select('family_id')
        .eq('id', patientProfileId)
        .single();
        
      if (profile) {
        const { data: familyMembers } = await supabase
          .from('family_members')
          .select('user_id')
          .eq('family_id', profile.family_id);
          
        if (familyMembers) {
          for (const member of familyMembers) {
            await sendNotification(member.user_id, { title: 'Prescription Ready', body: `Your prescription is ready for pickup at ${pharmacyName || 'the pharmacy'}.` });
          }
        }
      }
    }

    if (newStatus === 'completed') {
      // Gamification: Award points to the pharmacy for completing an order
      await awardPharmacyPoints(pharmacyId, 10);
      
      // Check if they earned a milestone badge (e.g. 100 orders completed)
      // This is a simplified check, in reality you'd count actual orders.
      const { count } = await supabase
        .from('pharmacy_orders')
        .select('*', { count: 'exact', head: true })
        .eq('pharmacy_id', pharmacyId)
        .eq('status', 'completed');
        
      if (count === 100) {
        await awardBadgeToPharmacy(pharmacyId, 'century_club');
      }
    }

    revalidatePath('/pharmacy');

    return { success: true, order: data };
  } catch (error: any) {
    console.error('Error updating order status:', error);
    return { success: false, error: error.message };
  }
}

export async function getPharmacyDashboardStats() {
  try {
    const { supabase, pharmacyId, pharmacyName } = await getAuthPharmacist();

    // 1. Total Pending/Processing Orders
    const { count: pendingCount } = await supabase
      .from('pharmacy_orders')
      .select('*', { count: 'exact', head: true })
      .eq('pharmacy_id', pharmacyId)
      .in('status', ['sent_to_pharmacy', 'processing']);

    // 2. Total Ready for pickup
    const { count: readyCount } = await supabase
      .from('pharmacy_orders')
      .select('*', { count: 'exact', head: true })
      .eq('pharmacy_id', pharmacyId)
      .eq('status', 'ready_for_pickup');

    // 3. Current gamification points/rating
    const { data: pharmacyData } = await supabase
      .from('pharmacies')
      .select('is_top_rated, created_at')
      .eq('id', pharmacyId)
      .single();

    return {
      success: true,
      stats: {
        pharmacyName,
        pendingOrders: pendingCount || 0,
        readyOrders: readyCount || 0,
        isTopRated: pharmacyData?.is_top_rated || false,
      }
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getPredictiveInventoryAlerts() {
  try {
    const { supabase, pharmacyId } = await getAuthPharmacist();

    // 1. Fetch all inventory items
    const { data: inventory, error: invError } = await supabase
      .from('pharmacy_inventory')
      .select('*')
      .eq('pharmacy_id', pharmacyId);

    if (invError) throw invError;
    if (!inventory || inventory.length === 0) return { success: true, alerts: [] };

    // 2. Fetch active medications from patient profiles (or general patient prescriptions)
    const { data: meds } = await supabase
      .from('medications')
      .select('*')
      .eq('status', 'active');
    
    const activeMedications = meds || [];

    // Helper to parse frequency into daily count
    const parseDailyFrequency = (freq: string): number => {
      const lower = (freq || '').toLowerCase().trim();
      if (lower.includes('once') || lower.includes('1 time') || lower === '1-0-0' || lower === '0-1-0' || lower === '0-0-1') return 1;
      if (lower.includes('twice') || lower.includes('2 times') || lower === '1-0-1' || lower === '1-1-0') return 2;
      if (lower.includes('thrice') || lower.includes('3 times') || lower === '1-1-1') return 3;
      if (lower.includes('four') || lower.includes('4 times')) return 4;
      const match = lower.match(/(\d+)\s*times/);
      if (match) return parseInt(match[1], 10);
      return 1; // default fallback
    };

    const alerts: any[] = [];

    inventory.forEach((item: any) => {
      // Find matching medications
      const matchingMeds = activeMedications.filter((med: any) => 
        med.name.toLowerCase().includes(item.medication_name.toLowerCase()) ||
        item.medication_name.toLowerCase().includes(med.name.toLowerCase())
      );

      // Compute total daily demand
      let dailyDemand = 0;
      matchingMeds.forEach((med: any) => {
        dailyDemand += parseDailyFrequency(med.frequency);
      });

      if (dailyDemand > 0) {
        const daysRemaining = item.stock_level / dailyDemand;
        const safeMargin = dailyDemand * 7; // 7 days of safe buffer

        if (item.stock_level < safeMargin || daysRemaining < 7) {
          alerts.push({
            id: item.id,
            medication_name: item.medication_name,
            stock_level: item.stock_level,
            daily_demand: dailyDemand,
            days_remaining: Math.max(0, Number(daysRemaining.toFixed(1))),
            recommended_reorder: dailyDemand * 30 // 30 days buffer
          });
        }
      }
    });

    return { success: true, alerts };
  } catch (error: any) {
    console.error('Error calculating predictive inventory alerts:', error);
    return { success: false, error: error.message };
  }
}

