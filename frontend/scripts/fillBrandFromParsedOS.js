#!/usr/bin/env node
// fillBrandFromParsedOS.js
// Usage: node scripts/fillBrandFromParsedOS.js [--dry] [--sample 10]

import { MongoClient } from 'mongodb';

// try to auto-load .env if dotenv is available
try { const dotenv = await import('dotenv'); if (dotenv && typeof dotenv.config === 'function') dotenv.config(); } catch (e) {}

async function main(){
  const argv = process.argv.slice(2);
  let dry = false, sample = 10, uri = process.env.MONGODB_URI, db = process.env.MONGODB_DB;
  for (let i=0;i<argv.length;i++){
    const a = argv[i];
    if (a === '--dry') dry = true;
    else if (a === '--sample' && argv[i+1]) { sample = parseInt(argv[i+1],10)||10; i++; }
    else if (a === '--uri' && argv[i+1]) { uri = argv[i+1]; i++; }
    else if (a === '--db' && argv[i+1]) { db = argv[i+1]; i++; }
  }

  if (!uri || !db) { console.error('MONGODB_URI or MONGODB_DB missing in env or args'); process.exit(2); }

  const client = new MongoClient(uri);
  await client.connect();
  const col = client.db(db).collection('visitors');

  // Filter: deviceBrand missing/null and parsed.os.name exists and non-empty
  const filter = { $and: [ { $or: [ { deviceBrand: null }, { deviceBrand: { $exists: false } } ] }, { 'parsed.os.name': { $exists: true, $ne: null, $ne: '' } } ] };

  if (dry) {
    const count = await col.countDocuments(filter);
    console.log('DRY: matching documents:', count);
    const samples = await col.find(filter, { projection: { parsed:1, deviceBrand:1, deviceModel:1, userAgent:1, postal:1, _locality:1 } }).limit(sample).toArray();
    samples.forEach(s => console.log(s._id.toString(), '-', (s.parsed && s.parsed.os && s.parsed.os.name) || 'N/A', '-', s.deviceModel || '-', s.postal || '-', s._locality || '-', (s.userAgent||'').slice(0,120).replace(/\n/g,' ')));
  } else {
    // Update deviceBrand to parsed.os.name
    const res = await col.updateMany(filter, [ { $set: { deviceBrand: '$parsed.os.name' } } ]);
    console.log('modified', res.modifiedCount);
  }

  await client.close();
}

main().catch(e=>{ console.error(e && e.stack || e); process.exit(1); });
