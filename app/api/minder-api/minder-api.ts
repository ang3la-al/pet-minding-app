import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

export async function GET() {
  try {
  const { data, error } = await supabase
    .from('minders')
    .select(`
      id,
      pet_types,
      pet_behaviors,
      available_dates,
      profiles!inner (
        full_name,
        avatar_url,
        city,
        postcode,
        user_type
      )
    `);

    if (error) {
      console.error('Supabase error:', error);
      return NextResponse.json({ message: 'Error fetching data' }, { status: 500 });
    }

    return NextResponse.json(data, { status: 200 });
  } catch (err) {
    console.error('Server error:', err);
    return NextResponse.json({ message: 'Server error' }, { status: 500 });
  }
}
