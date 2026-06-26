import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { cookies } from 'next/headers';

export async function GET() {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { data: policies, error } = await supabase
      .from('health_insurance_policies')
      .select(`
        *,
        coveredMembers:insurance_covered_members(
          id,
          profileId:profile_id,
          memberIdStr:member_id_str
        )
      `)
      .order('created_at', { ascending: false });

    if (error) throw error;

    // Map to camelCase
    const mappedPolicies = policies.map(p => ({
      id: p.id,
      familyId: p.family_id,
      providerName: p.provider_name,
      planName: p.plan_name,
      policyNumber: p.policy_number,
      groupNumber: p.group_number,
      type: p.type,
      status: p.status,
      coverageAmount: p.coverage_amount,
      utilizedAmount: p.utilized_amount,
      premiumAmount: p.premium_amount,
      issueDate: p.issue_date,
      renewalDate: p.renewal_date,
      primaryMemberId: p.primary_member_id,
      documentUrl: p.document_url,
      createdAt: p.created_at,
      updatedAt: p.updated_at,
      coveredMembers: p.coveredMembers
    }));

    return NextResponse.json({ policies: mappedPolicies });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { coveredMembers, ...policyData } = body;

    // Convert to snake_case for Supabase insertion
    const dbPayload = {
      family_id: policyData.familyId,
      provider_name: policyData.providerName,
      plan_name: policyData.planName,
      policy_number: policyData.policyNumber,
      group_number: policyData.groupNumber || null,
      type: policyData.type,
      status: policyData.status || 'active',
      coverage_amount: policyData.coverageAmount,
      utilized_amount: policyData.utilizedAmount || 0,
      premium_amount: policyData.premiumAmount || null,
      issue_date: policyData.issueDate || null,
      renewal_date: policyData.renewalDate,
      primary_member_id: policyData.primaryMemberId || null,
      document_url: policyData.documentUrl || null
    };

    const { data: policy, error } = await supabase
      .from('health_insurance_policies')
      .insert(dbPayload)
      .select()
      .single();

    if (error) throw error;

    let mappedMembers: any[] = [];

    // Insert covered members if provided
    if (coveredMembers && Array.isArray(coveredMembers) && coveredMembers.length > 0) {
      const membersPayload = coveredMembers.map((member: any) => ({
        policy_id: policy.id,
        profile_id: member.profileId,
        member_id_str: member.memberIdStr
      }));

      const { data: insertedMembers, error: membersError } = await supabase
        .from('insurance_covered_members')
        .insert(membersPayload)
        .select();

      if (membersError) throw membersError;
      mappedMembers = insertedMembers.map((m: any) => ({
        id: m.id,
        profileId: m.profile_id,
        memberIdStr: m.member_id_str
      }));
    }

    // Map back to camelCase
    const mappedPolicy = {
      id: policy.id,
      familyId: policy.family_id,
      providerName: policy.provider_name,
      planName: policy.plan_name,
      policyNumber: policy.policy_number,
      groupNumber: policy.group_number,
      type: policy.type,
      status: policy.status,
      coverageAmount: policy.coverage_amount,
      utilizedAmount: policy.utilized_amount,
      premiumAmount: policy.premium_amount,
      issueDate: policy.issue_date,
      renewalDate: policy.renewal_date,
      primaryMemberId: policy.primary_member_id,
      documentUrl: policy.document_url,
      createdAt: policy.created_at,
      updatedAt: policy.updated_at,
      coveredMembers: mappedMembers
    };

    return NextResponse.json({ policy: mappedPolicy });
  } catch (err: any) {
    console.error("Insurance POST Error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const supabase = await createClient();
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');

  if (!id) {
    return NextResponse.json({ error: 'Missing ID' }, { status: 400 });
  }

  const { error } = await supabase.from('health_insurance_policies').delete().eq('id', id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}

export async function PUT(req: Request) {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { id, coveredMembers, ...policyData } = body;

    if (!id) {
      return NextResponse.json({ error: 'Missing Policy ID' }, { status: 400 });
    }

    // Convert to snake_case for Supabase update
    const dbPayload = {
      provider_name: policyData.providerName,
      plan_name: policyData.planName,
      policy_number: policyData.policyNumber,
      group_number: policyData.groupNumber || null,
      type: policyData.type,
      status: policyData.status || 'active',
      coverage_amount: policyData.coverageAmount,
      utilized_amount: policyData.utilizedAmount,
      premium_amount: policyData.premiumAmount || null,
      issue_date: policyData.issueDate || null,
      renewal_date: policyData.renewalDate,
      primary_member_id: policyData.primaryMemberId || null,
      document_url: policyData.documentUrl || null,
      updated_at: new Date().toISOString()
    };

    const { data: policy, error } = await supabase
      .from('health_insurance_policies')
      .update(dbPayload)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    let mappedMembers: any[] = [];

    // Delete existing members and insert new ones
    if (coveredMembers && Array.isArray(coveredMembers)) {
      const { error: deleteError } = await supabase
        .from('insurance_covered_members')
        .delete()
        .eq('policy_id', id);

      if (deleteError) throw deleteError;

      if (coveredMembers.length > 0) {
        const membersPayload = coveredMembers.map((member: any) => ({
          policy_id: id,
          profile_id: member.profileId,
          member_id_str: member.memberIdStr
        }));

        const { data: insertedMembers, error: membersError } = await supabase
          .from('insurance_covered_members')
          .insert(membersPayload)
          .select();

        if (membersError) throw membersError;
        mappedMembers = insertedMembers.map((m: any) => ({
          id: m.id,
          profileId: m.profile_id,
          memberIdStr: m.member_id_str
        }));
      }
    } else {
      // If no members provided, try to fetch existing ones to keep the response consistent
      const { data: existingMembers } = await supabase
        .from('insurance_covered_members')
        .select('*')
        .eq('policy_id', id);
        
      if (existingMembers) {
        mappedMembers = existingMembers.map((m: any) => ({
          id: m.id,
          profileId: m.profile_id,
          memberIdStr: m.member_id_str
        }));
      }
    }

    // Map back to camelCase
    const mappedPolicy = {
      id: policy.id,
      familyId: policy.family_id,
      providerName: policy.provider_name,
      planName: policy.plan_name,
      policyNumber: policy.policy_number,
      groupNumber: policy.group_number,
      type: policy.type,
      status: policy.status,
      coverageAmount: policy.coverage_amount,
      utilizedAmount: policy.utilized_amount,
      premiumAmount: policy.premium_amount,
      issueDate: policy.issue_date,
      renewalDate: policy.renewal_date,
      primaryMemberId: policy.primary_member_id,
      documentUrl: policy.document_url,
      createdAt: policy.created_at,
      updatedAt: policy.updated_at,
      coveredMembers: mappedMembers
    };

    return NextResponse.json({ policy: mappedPolicy });
  } catch (err: any) {
    console.error("Insurance PUT Error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
