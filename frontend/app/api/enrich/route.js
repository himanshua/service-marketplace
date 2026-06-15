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

    // 1) Enrich first: this endpoint often succeeds for person-level lookups.
    const enrichParams = new URLSearchParams({ name });
    if (customer_birth_place) enrichParams.set('location', String(customer_birth_place));

    const enrichResponse = await fetch(
      `https://api.peopledatalabs.com/v5/person/enrich?${enrichParams.toString()}`,
      {
        method: 'GET',
        headers: { 'X-Api-Key': process.env.ENRICH_API_KEY },
      }
    );

    const enrichData = await enrichResponse.json();

    if (enrichResponse.ok && enrichData?.data) {
      return NextResponse.json({
        success: true,
        method: 'enrich',
        data: [enrichData.data],
      });
    }

    // 2) Search fallback: keep this broad and return candidate list.
    const searchResponse = await fetch('https://api.peopledatalabs.com/v5/person/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Api-Key': process.env.ENRICH_API_KEY },
      body: JSON.stringify({
        query: {
          bool: {
            must: [{ match: { full_name: name } }],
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
