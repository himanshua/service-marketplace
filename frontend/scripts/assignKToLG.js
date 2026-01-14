#!/usr/bin/env node
// assignKToLG.js
// Usage: node scripts/assignKToLG.js [--dry] [--sample 10]

import { MongoClient } from 'mongodb';

// try to auto-load .env if dotenv is available
try { const dotenv = await import('dotenv'); if (dotenv && typeof dotenv.config === 'function') dotenv.config(); } catch (e) {}

async function main(){
  const argv = process.argv.slice(2);
  let dry = false; let sample = 10; let uri = process.env.MONGODB_URI; let db = process.env.MONGODB_DB;
  for (let i=0;i<argv.length;i++){
    const a = argv[i];
    if (a === '--dry') dry = true;
    else if (a === '--sample' && argv[i+1]) { sample = parseInt(argv[i+1],10)||10; i++; }
    else if (a === '--uri' && argv[i+1]) { uri = argv[i+1]; i++; }
    else if (a === '--db' && argv[i+1]) { db = argv[i+1]; i++; }
  }
  if (!uri || !db) { console.error('MONGODB_URI or MONGODB_DB missing'); process.exit(2); }

  const client = new MongoClient(uri);
  await client.connect();
  const col = client.db(db).collection('visitors');

  // Match documents where deviceBrand is null/absent AND deviceModel looks like 'K' or 'K 1' or starts with K<number>
  const brandMissing = { $or: [ { deviceBrand: null }, { deviceBrand: { $exists: false } } ] };
  const kModel = { deviceModel: { $regex: '^k(\b|\s|\d)', $options: 'i' } };
  // Also match UAs like '(Android 10; K)' where model appears as 'K' inside UA
  const kUa = { userAgent: { $regex: '\(.*;\s*K\)', $options: 'i' } };

  const filter = { $and: [ brandMissing, { $or: [kModel, kUa] } ] };

  if (dry) {
    const count = await col.countDocuments(filter);
    console.log('DRY: would update documents:', count);
    const samples = await col.find(filter, { projection: { deviceBrand:1, deviceModel:1, userAgent:1, postal:1, _locality:1 } }).limit(sample).toArray();
    samples.forEach(s => console.log(s._id.toString(), '-', s.deviceBrand, '-', s.deviceModel, '-', s.postal||'-', s._locality||'-', (s.userAgent||'').slice(0,120).replace(/\n/g,' ')));
  } else {
    const res = await col.updateMany(filter, { $set: { deviceBrand: 'LG' } });
    console.log('modified', res.modifiedCount);
  }

  await client.close();
}

main().catch(e=>{ console.error(e && e.stack || e); process.exit(1); });
