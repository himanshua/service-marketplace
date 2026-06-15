import { NextResponse } from 'next/server';

const formatResult = (p, source, score = 'N/A') => ({
  success: true,
  source,
  confidence_score: score,
  matched_name: p.full_name || null,
  phones: p.phone_numbers || [],
  emails: p.emails || [],
  linkedin: p.linkedin_url || null,
  instagram: p.instagram_url || null,
  job_title: p.job_title || null,
  company: p.job_company_name || null,
});

export async function POST(req) {
  const { customer_name, customer_birth_place, customer_birth_day } = await req.json();
  const password = req.headers.get('Authorization');

  // Verify Admin Password
  if (password !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const birthYear = customer_birth_day ? customer_birth_day.split('.').pop() : null;

  // 1. TRY ENRICH API FIRST (precise match)
  const enrichParams = new URLSearchParams({ name: customer_name });
  if (customer_birth_place) enrichParams.set('location', customer_birth_place);
  if (birthYear) enrichParams.set('birth_year', birthYear);

  const enrichResponse = await fetch(
    `https://api.peopledatalabs.com/v5/person/enrich?${enrichParams.toString()}`,
    { headers: { 'X-Api-Key': process.env.ENRICH_API_KEY } }
  );

  const enrichData = await enrichResponse.json();

  if (enrichResponse.ok && enrichData.data) {
    return NextResponse.json(
      formatResult(enrichData.data, 'enrich', enrichData.likelihood ?? 'N/A'),
      { status: 200 }
    );
  }

  // 2. FALLBACK: SEARCH API (relaxed match — any signal matches)
  const searchResponse = await fetch('https://api.peopledatalabs.com/v5/person/search', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Api-Key': process.env.ENRICH_API_KEY,
    },
    body: JSON.stringify({
      query: {
        bool: {
          should: [
            { match: { name: customer_name } },
            { match: { location: customer_birth_place } },
            ...(birthYear ? [{ term: { birth_year: birthYear } }] : []),
          ],
          minimum_should_match: 1,
        },
      },
      size: 1,
      sort: [{ _score: { order: 'desc' } }],
    }),
  });

  const searchData = await searchResponse.json();

  if (searchResponse.ok && searchData.data && searchData.data.length > 0) {
    return NextResponse.json(
      formatResult(searchData.data[0], 'search', searchData.scores?.[0] ?? 'N/A'),
      { status: 200 }
    );
  }

  return NextResponse.json({ success: false }, { status: 200 });
}
