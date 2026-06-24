import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { v4 as uuidv4 } from 'uuid';

export async function POST(req: NextRequest) {
  try {
    const { profileId } = await req.json();

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Verify ABHA is linked
    const { data: profile } = await supabase
      .from('patient_profiles')
      .select('is_abha_linked')
      .eq('id', profileId)
      .single();

    if (!profile?.is_abha_linked) {
      return NextResponse.json({ error: 'ABHA is not linked to this profile.' }, { status: 400 });
    }

    // Generate a Mock Digital Health Record (Text format) simulating FHIR data
    const mockReportContent = `
APOLLO HOSPITALS - DIGITAL HEALTH RECORD
Date: Oct 24, 2026
Source: ABDM (Ayushman Bharat Digital Mission) Network
Authenticity: Digitally Signed by HIE-CM

--- COMPREHENSIVE METABOLIC PANEL ---
Haemoglobin: 14.2 g/dL (Normal: 13.8 - 17.2)
HbA1c: 6.8 % (High) - Target below 5.7%
Fasting Blood Sugar: 115 mg/dL (High)
Total Cholesterol: 210 mg/dL (Borderline High)
Thyroid (TSH): 2.4 mIU/L (Normal)
Blood Pressure: 135/85 mmHg (Elevated)
Body Weight: 82 kg

Interpretation: Patient shows signs of pre-diabetes with elevated HbA1c and fasting sugar. Cholesterol is borderline high. Lifestyle modifications recommended.
    `.trim();

    const fileName = `abdm_sync_report_${Date.now()}.txt`;
    const filePath = `${user.id}/${profileId}/${fileName}`;
    
    // Upload text file to Supabase Storage
    const { error: uploadError } = await supabase.storage
      .from('vault')
      .upload(filePath, mockReportContent, {
        contentType: 'text/plain',
        upsert: false
      });

    if (uploadError) {
      throw uploadError;
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('vault')
      .getPublicUrl(filePath);

    // Insert into vault_documents
    const { data: document, error: dbError } = await supabase
      .from('vault_documents')
      .insert({
        profile_id: profileId,
        title: 'Apollo Hospitals - Routine Checkup (ABDM Sync)',
        document_type: 'lab_report',
        file_path: filePath,
        file_url: publicUrl,
        date: new Date().toISOString().split('T')[0],
        tags: ['abdm', 'blood_test', 'auto-sync'],
        is_parsed: false
      })
      .select()
      .single();

    if (dbError) {
      throw dbError;
    }

    console.log(`[ABDM MOCK] Successfully synced record for Profile: ${profileId}`);

    return NextResponse.json({ 
      success: true, 
      document 
    });
  } catch (error: any) {
    console.error('ABHA Sync Records Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
