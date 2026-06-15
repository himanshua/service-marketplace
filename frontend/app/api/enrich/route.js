import { NextResponse } from 'next/server';

export async function POST(req) {
  const { customer_name, customer_birth_place } = await req.json();
  const password = req.headers.get('Authorization');

  if (password !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // --- STEP 1: ATTEMPT ENRICH API (Precision) ---
  const enrichParams = new URLSearchParams({
    name: customer_name,
    location: customer_birth_place,
  });

  const enrichResponse = await fetch(
    `https://api.peopledatalabs.com/v5/person/enrich?${enrichParams.toString()}`,
    {
      method: 'GET',
      headers: { 'X-Api-Key': process.env.ENRICH_API_KEY },
    }
  );

  const enrichData = await enrichResponse.json();

  if (enrichResponse.ok && enrichData.data) {
    const p = enrichData.data;
    return NextResponse.json({
      success: true,
      method: 'enrich',
      data: {
        full_name: p.full_name,
        phone_numbers: p.phone_numbers,
        emails: p.emails,
        linkedin_url: p.linkedin_url,
        instagram_url: p.instagram_url,
        job_title: p.job_title,
      },
    });
  }

  // --- STEP 2: FALLBACK TO SEARCH API (Relaxed) ---
  const searchResponse = await fetch('https://api.peopledatalabs.com/v5/person/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Api-Key': process.env.ENRICH_API_KEY },
    body: JSON.stringify({
      query: {
        bool: {
          must: [{ match: { name: customer_name } }],
          should: [
            // If the location matches, boost the score by 10x
            { match: { 'location.name': { query: customer_birth_place, boost: 10 } } },
          ],
        },
      },
      size: 3, // Get top 3, we will sort them ourselves
    }),
  });

  const searchData = await searchResponse.json();
  if (searchResponse.ok && searchData.data && searchData.data.length > 0) {
    return NextResponse.json({ success: true, method: 'search', data: searchData.data[0] });
  }

  return NextResponse.json({ success: false });
}
