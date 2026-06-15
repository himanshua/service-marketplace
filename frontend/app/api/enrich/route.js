import { NextResponse } from 'next/server';

export async function POST(req) {
  const { customer_name, customer_birth_place } = await req.json();
  const password = req.headers.get('Authorization');

  if (password !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Search API only: returns an array in searchData.data
  const searchResponse = await fetch('https://api.peopledatalabs.com/v5/person/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Api-Key': process.env.ENRICH_API_KEY },
    body: JSON.stringify({
      query: {
        bool: {
          must: [
            { match: { name: customer_name } },
          ],
        },
      },
      size: 10,
    }),
  });

  const searchData = await searchResponse.json();

  if (!searchResponse.ok) {
    return NextResponse.json({ success: false, data: [] }, { status: searchResponse.status });
  }

  return NextResponse.json({
    success: true,
    method: 'search',
    data: searchData.data || [],
  });
}
