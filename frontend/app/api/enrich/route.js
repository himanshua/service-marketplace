import { NextResponse } from 'next/server';

const cleanName = (name) => {
  if (!name) return '';
  return name.replace(/[._]/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
};

const extractBirthYear = (dateStr) => {
  if (!dateStr || !dateStr.includes('.')) return null;
  const parts = dateStr.split('.');
  return parts.length === 3 && !isNaN(parts[2]) ? parseInt(parts[2], 10) : null;
};

export async function POST(request) {
  try {
    // 1. SECURITY CHECK: Verify the password sent from the frontend
    const authHeader = request.headers.get('Authorization');
    if (authHeader !== process.env.ADMIN_PASSWORD) {
      return NextResponse.json({ error: 'Unauthorized: Incorrect Password' }, { status: 401 });
    }

    // 2. Parse the request data
    const body = await request.json();
    const { customer_id, customer_name, customer_birth_place, customer_birth_day } = body;

    if (!customer_name || !customer_birth_place) {
      return NextResponse.json({ error: 'Name and location are required.' }, { status: 400 });
    }

    const payload = {
      name: cleanName(customer_name),
      location: customer_birth_place,
    };

    const birthYear = extractBirthYear(customer_birth_day);
    if (birthYear) payload.birth_date = `${birthYear}`;

    // 3. Call the external Enrichment API
    const response = await fetch('https://api.peopledatalabs.com/v5/person/enrich', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Api-Key': process.env.ENRICH_API_KEY,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      return NextResponse.json({ error: 'API lookup failed' }, { status: response.status });
    }

    const result = await response.json();

    if (result.status !== 200 || !result.data) {
      return NextResponse.json({ message: 'No data found.' }, { status: 404 });
    }

    // 4. Return the cleaned contact data
    const p = result.data;
    return NextResponse.json(
      {
        customer_id,
        matched_name: p.full_name,
        emails: p.emails || [],
        phones: p.phone_numbers || [],
        linkedin: p.linkedin_url || null,
        facebook: p.facebook_url || null,
        instagram: p.instagram_url || null,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Enrichment error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
