export const dynamic = 'force-dynamic'

import { MongoClient } from 'mongodb'

const mongoUri = process.env.MONGO_URI

async function getClient() {
  if (!mongoUri) throw new Error('MONGO_URI not set')
  const client = new MongoClient(mongoUri)
  await client.connect()
  return client
}

export async function GET(req) {
  try {
    const url = new URL(req.url)
    const ageParam = url.searchParams.get('age')
    const age = parseInt(ageParam, 10)
    if (!Number.isFinite(age)) {
      return new Response(JSON.stringify({ error: 'age query param required' }), { status: 400 })
    }

    const client = await getClient()
    const db = client.db()
    const col = db.collection('maturities')
    const docs = await col.find({ start: { $lte: age }, end: { $gte: age } }).toArray()
    await client.close()
    return new Response(JSON.stringify({ value: docs, Count: docs.length }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (err) {
    console.error('API /api/maturity/for-age error', err)
    return new Response(JSON.stringify({ error: err.message }), { status: 500 })
  }
}
