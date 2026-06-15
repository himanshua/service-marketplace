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
          must: [
            { match: { name: customer_name } },
            // Removed the filter/should blocks to get a wider net of results
          ],
        },
      },
      size: 10, // Increase this to get 10 results instead of 1
    }),
  });

  const searchData = await searchResponse.json();

  // Return the entire list of data
  return NextResponse.json({
    success: true,
    method: 'search',
    data: searchData.data, // This is now an array of up to 10 people
  });
}
