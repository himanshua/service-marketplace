import { NextResponse } from 'next/server';

export async function POST(req) {
  try {
    const { customer_name, customer_birth_place } = await req.json();
    const password = req.headers.get('Authorization');

    if (password !== process.env.ADMIN_PASSWORD) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const name = String(customer_name || '').trim();
    if (!name) {
      return NextResponse.json({ success: false, method: 'search', data: [], reason: 'empty_name' }, { status: 200 });
    }

    // Search API only: returns an array in searchData.data
    const searchResponse = await fetch('https://api.peopledatalabs.com/v5/person/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Api-Key': process.env.ENRICH_API_KEY },
      body: JSON.stringify({
        query: {
          bool: {
            must: [{ match: { name } }],
          },
        },
        size: 10,
      }),
    });

    const searchData = await searchResponse.json();

    if (!searchResponse.ok) {
      console.error('PDL search error', {
        status: searchResponse.status,
        name,
        customer_birth_place,
        response: searchData,
      });
      return NextResponse.json({ success: false, method: 'search', data: [], reason: `upstream_${searchResponse.status}` }, { status: 200 });
    }

    return NextResponse.json({
      success: true,
      method: 'search',
      data: searchData.data || [],
    });
  } catch (error) {
    console.error('Enrich route failure', error);
    return NextResponse.json({ success: false, method: 'search', data: [], reason: 'server_error' }, { status: 200 });
  }
}
