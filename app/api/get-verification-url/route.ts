// src/app/api/get-verification-url/route.ts
import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

// Constants
const BUCKET_NAME = 'id-verifications';
const URL_EXPIRATION_SECONDS = 3600; // 1 hour

// Environment variables validation
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceKey) {
  throw new Error('Supabase URL and Service Role Key must be defined in environment variables');
}

// Initialize Supabase admin client
const supabaseAdmin = createClient(supabaseUrl, serviceKey);

interface RequestBody {
  filePath: string;
}

export async function POST(request: Request) {
  try {
    // Parse and validate request body
    const { filePath }: RequestBody = await request.json();
    
    if (!filePath || typeof filePath !== 'string') {
      return NextResponse.json(
        { error: 'File path is required and must be a string' }, 
        { status: 400 }
      );
    }

    // Normalize file path
    const actualFilePath = filePath.includes(`${BUCKET_NAME}/`)
      ? filePath.split(`${BUCKET_NAME}/`)[1]
      : filePath;

    // Generate signed URL
    const { data, error } = await supabaseAdmin
      .storage
      .from(BUCKET_NAME)
      .createSignedUrl(actualFilePath, URL_EXPIRATION_SECONDS);

    if (error) {
      console.error('Supabase error:', error);
      return NextResponse.json(
        { 
          error: 'Failed to generate secure URL', 
          details: error.message 
        }, 
        { status: 500 }
      );
    }

    if (!data?.signedUrl) {
      console.error('No signed URL returned from Supabase');
      return NextResponse.json(
        { error: 'Failed to generate secure URL' }, 
        { status: 500 }
      );
    }

    return NextResponse.json({ signedUrl: data.signedUrl });
    
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json(
      { error: 'An unexpected error occurred' },
      { status: 500 }
    );
  }
}