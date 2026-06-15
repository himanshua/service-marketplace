import { NextResponse } from 'next/server';

export async function POST(req) {
  const { customer_name, customer_birth_place, customer_birth_day } = await req.json();
  const password = req.headers.get('Authorization');

  // Verify Admin Password
  if (password !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const birthYear = customer_birth_day ? customer_birth_day.split('.').pop() : null;

  const response = await fetch('https://api.peopledatalabs.com/v5/person/search', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Api-Key': process.env.ENRICH_API_KEY,
    },
    body: JSON.stringify({
      query: {
        bool: {
          must: [{ match: { name: customer_name } }],
          should: [{ match: { location: customer_birth_place } }, { term: { birth_year: birthYear } }],
          minimum_should_match: 0,
        },
      },
      size: 1,
      sort: [{ _score: { order: 'desc' } }],
    }),
  });

  const searchData = await response.json();

  // CRITICAL CHANGE: Search API returns 'data' as an ARRAY.
  // We must access the first item [0] to get the person's info.
  if (response.ok && searchData.data && searchData.data.length > 0) {
    const p = searchData.data[0];

    return NextResponse.json(
      {
        success: true,
        confidence_score: searchData.scores ? searchData.scores[0] : 'N/A',
        matched_name: p.full_name || null,
        phones: p.phone_numbers || [],
        emails: p.emails || [],
        linkedin: p.linkedin_url || null,
        instagram: p.instagram_url || null,
        job_title: p.job_title || null,
        company: p.job_company_name || null,
      },
      { status: 200 }
    );
  }

  return NextResponse.json({ success: false }, { status: 200 });
}
