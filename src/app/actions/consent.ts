'use server';

import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function grantConsent(
  profileId: string, 
  userId: string, 
  purpose: 'clinical_care' | 'ai_processing' | 'abdm_sync' | 'research' | 'telemedicine'
) {
  try {
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from('dpdp_consent_ledger')
      .select('version')
      .eq('profile_id', profileId)
      .eq('purpose', purpose)
      .order('version', { ascending: false })
      .limit(1)
      .single();

    const nextVersion = existing ? existing.version + 1 : 1;

    // Insert new consent
    const { error: insertError } = await supabaseAdmin
      .from('dpdp_consent_ledger')
      .insert({
        profile_id: profileId,
        granted_by_user_id: userId,
        purpose,
        status: 'active',
        version: nextVersion,
      });

    if (insertError) throw insertError;

    // Log the action
    await logAuditAction(profileId, userId, 'write', 'dpdp_consent_ledger', null, { purpose, action: 'granted' });
    
    revalidatePath('/profiles');
    return { success: true };
  } catch (error: any) {
    console.error('Consent grant error:', error);
    return { success: false, error: error.message };
  }
}

export async function withdrawConsent(
  profileId: string, 
  userId: string, 
  purpose: 'clinical_care' | 'ai_processing' | 'abdm_sync' | 'research' | 'telemedicine'
) {
  try {
    const { error } = await supabaseAdmin
      .from('dpdp_consent_ledger')
      .update({ status: 'withdrawn', withdrawn_at: new Date().toISOString() })
      .eq('profile_id', profileId)
      .eq('purpose', purpose)
      .eq('status', 'active');

    if (error) throw error;

    // Log the action
    await logAuditAction(profileId, userId, 'write', 'dpdp_consent_ledger', null, { purpose, action: 'withdrawn' });

    revalidatePath('/profiles');
    return { success: true };
  } catch (error: any) {
    console.error('Consent withdraw error:', error);
    return { success: false, error: error.message };
  }
}

export async function logAuditAction(
  profileId: string,
  actorUserId: string,
  action: 'read' | 'write' | 'share' | 'export' | 'delete',
  resourceType: string,
  resourceId: string | null = null,
  metadata: any = {}
) {
  try {
    await supabaseAdmin.from('dpdp_audit_log').insert({
      profile_id: profileId,
      actor_user_id: actorUserId,
      action,
      resource_type: resourceType,
      resource_id: resourceId,
      metadata
    });
  } catch (e) {
    console.error("Failed to log DPDP action:", e);
    // Best effort logging
  }
}

export async function exportProfileDataDSAR(profileId: string, userId: string) {
  try {
    // 1. Audit the export request
    await logAuditAction(profileId, userId, 'export', 'all_profile_data');

    // 2. Fetch the data (simplified for v1 JSON export)
    const { data: profile } = await supabaseAdmin.from('patient_profiles').select('*').eq('id', profileId).single();
    const { data: observations } = await supabaseAdmin.from('fhir_observation').select('*').eq('patient_id', profileId);
    const { data: diagnostics } = await supabaseAdmin.from('fhir_diagnostic_report').select('*').eq('patient_id', profileId);

    const exportBundle = {
      profile,
      clinical_records: {
        observations,
        diagnostics
      },
      exported_at: new Date().toISOString()
    };

    return { success: true, data: exportBundle };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
