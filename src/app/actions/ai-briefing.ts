'use server';

import { createClient } from '@/lib/supabase/server';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { GoogleGenAI } from '@google/genai';

// Initialize Gemini API
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export async function generateMonthlyBriefing(month: number, year: number) {
  try {
    const supabase = await createClient();
    
    // Get the current user's family
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data: familyMember } = await supabase
      .from('family_members')
      .select('family_id')
      .eq('user_id', user.id)
      .single();

    if (!familyMember?.family_id) {
      throw new Error('Family not found');
    }
    const familyId = familyMember.family_id;

    // Check if report already exists for this month
    const { data: existingReport } = await supabase
      .from('health_briefings')
      .select('id, report_markdown')
      .eq('family_id', familyId)
      .eq('month', month)
      .eq('year', year)
      .single();

    if (existingReport) {
      return { success: true, report: existingReport.report_markdown };
    }

    // 1. Gather Family Data (Anonymized/Aggregated)
    const { data: profiles } = await supabase
      .from('patient_profiles')
      .select('id, first_name, age_group')
      .eq('family_id', familyId);
      
    if (!profiles || profiles.length === 0) {
      throw new Error('No family members found');
    }
    
    const profileIds = profiles.map(p => p.id);
    
    // Calculate date ranges
    const startDate = new Date(year, month - 1, 1).toISOString();
    const endDate = new Date(year, month, 0).toISOString();

    // Fetch fitness data
    const { data: fitnessData } = await supabase
      .from('fitness_daily')
      .select('profile_id, steps, active_minutes, avg_heart_rate, date')
      .in('profile_id', profileIds)
      .gte('date', startDate)
      .lte('date', endDate);

    // Fetch active medications
    const { data: medications } = await supabase
      .from('medications')
      .select('profile_id, name, status')
      .in('profile_id', profileIds)
      .eq('status', 'active');
      
    // Fetch upcoming/recent appointments
    const { data: appointments } = await supabase
      .from('appointments')
      .select('patient_profile_id, status, scheduled_at, purpose')
      .in('patient_profile_id', profileIds)
      .gte('scheduled_at', startDate);

    // Build context string for the AI
    let context = `Family Monthly Health Context (Month: ${month}, Year: ${year})\n\n`;
    
    profiles.forEach(profile => {
      context += `Member: ${profile.first_name} (Age Group: ${profile.age_group || 'Unknown'})\n`;
      
      const memberFitness = (fitnessData || []).filter(f => f.profile_id === profile.id);
      if (memberFitness.length > 0) {
        const avgSteps = Math.round(memberFitness.reduce((sum, d) => sum + (d.steps || 0), 0) / memberFitness.length);
        context += `- Average Daily Steps: ${avgSteps}\n`;
      } else {
        context += `- No wearable fitness data recorded.\n`;
      }
      
      const memberMeds = (medications || []).filter(m => m.profile_id === profile.id);
      if (memberMeds.length > 0) {
        context += `- Active Medications: ${memberMeds.map(m => m.name).join(', ')}\n`;
      }
      
      const memberAppts = (appointments || []).filter(a => a.patient_profile_id === profile.id);
      if (memberAppts.length > 0) {
        context += `- Appointments this month: ${memberAppts.length} (Includes: ${memberAppts.map(a => a.purpose || 'Checkup').join(', ')})\n`;
      }
      
      context += '\n';
    });

    // 2. Invoke Gemini API
    const prompt = `
You are a highly experienced family physician and health data analyst.
Analyze the following health telemetry and activity data for a family over the past month.
Provide an executive "Monthly Health Briefing". 
DO NOT diagnose any illnesses. 
DO provide encouraging feedback, highlight positive trends (like good step counts), and offer general preventative advice based on the data.
Format your response in clean Markdown with clear headings.

Data:
${context}
    `;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt
    });
    
    const responseText = response.text;

    // 3. Save Report
    // Since RLS requires service role to bypass user RLS on insert if policy dictates, or we can use regular client if RLS allows.
    // Our migration says "Service roles can manage health briefings". 
    // We should use admin client.
    const supabaseAdmin = createClient(); // Actually, in Next.js Server Actions, standard createClient uses cookies, so it acts as the user.
    // Let's check RLS: The migration has `CREATE POLICY "Service roles can manage health briefings"`.
    // Wait, if it's only service roles, `createClient` (user context) will fail to insert.
    // I will use supabaseAdmin.
    
    const adminClient = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        }
      }
    );

    const { error: insertError } = await adminClient
      .from('health_briefings')
      .insert({
        family_id: familyId,
        month,
        year,
        report_markdown: responseText
      });

    if (insertError) {
      console.error('Error saving briefing:', insertError);
      throw new Error('Failed to save generated briefing');
    }

    return { success: true, report: responseText };

  } catch (error: any) {
    console.error('generateMonthlyBriefing Error:', error);
    return { success: false, error: error.message || 'Failed to generate briefing' };
  }
}
