import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

// Magic byte sequences for allowed file types
const MAGIC_BYTES = {
  PDF: [0x25, 0x50, 0x44, 0x46], // %PDF
  JPEG: [0xFF, 0xD8, 0xFF],
  PNG: [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A],
};

function validateMagicBytes(buffer: Uint8Array): { isValid: boolean; type: string | null } {
  // Check PDF
  if (buffer.length >= 4 && buffer[0] === MAGIC_BYTES.PDF[0] && buffer[1] === MAGIC_BYTES.PDF[1] && buffer[2] === MAGIC_BYTES.PDF[2] && buffer[3] === MAGIC_BYTES.PDF[3]) {
    return { isValid: true, type: 'application/pdf' };
  }
  
  // Check JPEG
  if (buffer.length >= 3 && buffer[0] === MAGIC_BYTES.JPEG[0] && buffer[1] === MAGIC_BYTES.JPEG[1] && buffer[2] === MAGIC_BYTES.JPEG[2]) {
    return { isValid: true, type: 'image/jpeg' };
  }
  
  // Check PNG
  if (buffer.length >= 8 && buffer[0] === MAGIC_BYTES.PNG[0] && buffer[1] === MAGIC_BYTES.PNG[1] && buffer[2] === MAGIC_BYTES.PNG[2] && buffer[3] === MAGIC_BYTES.PNG[3] && buffer[4] === MAGIC_BYTES.PNG[4] && buffer[5] === MAGIC_BYTES.PNG[5] && buffer[6] === MAGIC_BYTES.PNG[6] && buffer[7] === MAGIC_BYTES.PNG[7]) {
    return { isValid: true, type: 'image/png' };
  }
  
  return { isValid: false, type: null };
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File;
    const profileId = formData.get('profileId') as string;
    const category = formData.get('category') as string;

    if (!file || !profileId || !category) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: 'File exceeds 10MB limit' }, { status: 413 });
    }

    // Must-fix 3: RLS equivalent check for profile access before allowing upload
    const { data: hasAccess, error: accessError } = await supabase.rpc('check_profile_access', {
      target_profile_id: profileId
    });
    
    // Fallback if RPC doesn't exist: Manual query against family_members
    if (accessError || hasAccess === undefined) {
      const { data: profileAccess, error: profileAccessError } = await supabase
        .from('patient_profiles')
        .select('family_id')
        .eq('id', profileId)
        .single();
        
      if (profileAccessError || !profileAccess) {
        return NextResponse.json({ error: 'Profile not found or access denied' }, { status: 403 });
      }
      
      const { data: familyMember } = await supabase
        .from('family_members')
        .select('id')
        .eq('family_id', profileAccess.family_id)
        .eq('user_id', user.id)
        .single();
        
      if (!familyMember) {
        return NextResponse.json({ error: 'Unauthorized access to this profile' }, { status: 403 });
      }
    } else if (!hasAccess) {
       return NextResponse.json({ error: 'Unauthorized access to this profile' }, { status: 403 });
    }

    // Must-fix 1: Server-side validation via magic bytes
    const arrayBuffer = await file.arrayBuffer();
    const buffer = new Uint8Array(arrayBuffer);
    
    const { isValid, type } = validateMagicBytes(buffer);
    
    if (!isValid) {
      return NextResponse.json({ error: 'Invalid file type. Only PDF, JPEG, and PNG are allowed.' }, { status: 415 });
    }

    const fileName = `${profileId}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    
    // Upload to Supabase Storage
    const { data: storageData, error: storageError } = await supabase.storage
      .from('vault_files')
      .upload(fileName, file, {
        contentType: type || file.type,
        upsert: false
      });

    if (storageError) {
      console.error('Storage error:', storageError);
      return NextResponse.json({ error: 'Failed to upload file to secure storage' }, { status: 500 });
    }

    // We do NOT use getPublicUrl here. We store the path.
    const storagePath = storageData.path;

    // Insert into fhir_document_reference
    let actualCategory = 'diagnostic';
    if (category === 'prescription') actualCategory = 'clinical';
    
    const docRecord = {
      profile_id: profileId,
      title: file.name.replace(/\.[^/.]+$/, ""),
      category: actualCategory,
      type_code: category,
      type_display: category,
      content_type: type, // Validated MIME type
      content_url: storagePath, // Store path instead of public URL
      date: new Date().toISOString(),
      status: 'current',
      is_parsed: false,
      is_indexed: false
    };

    const { data: dbDoc, error: dbError } = await supabase
      .from('fhir_document_reference')
      .insert(docRecord)
      .select()
      .single();

    if (dbError) {
      console.error('DB Insert error:', dbError);
      // Try to clean up storage if DB insert fails
      await supabase.storage.from('vault_files').remove([storagePath]);
      return NextResponse.json({ error: 'Failed to save document metadata' }, { status: 500 });
    }

    return NextResponse.json({ success: true, document: dbDoc });

  } catch (error: any) {
    console.error('Upload route error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
