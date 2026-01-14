#!/usr/bin/env node
// checkDeviceBrands.js
// Usage: node scripts/checkDeviceBrands.js [--sample 10]

import { MongoClient } from 'mongodb';

// try to auto-load .env if dotenv is available
try {
  const dotenv = await import('dotenv');
  if (dotenv && typeof dotenv.config === 'function') dotenv.config();
} catch (e) {
  // ignore if dotenv not installed
}

async function main(){
  const argv = process.argv.slice(2);
  let sample = 10;
  let postal = null;
  for(let i=0;i<argv.length;i++){
    if (argv[i]==='--sample' && argv[i+1]) { sample = parseInt(argv[i+1],10) || 10; i++; }
    if (argv[i]==='--postal' && argv[i+1]) { postal = argv[i+1]; i++; }
  }

  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB;
  if (!uri || !dbName) {
    console.error('MONGODB_URI or MONGODB_DB missing in env');
    process.exit(2);
  }

  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db(dbName);
  const col = db.collection('visitors');

  console.log('Counting documents by deviceBrand...');
  const match = postal ? { postal: postal } : {};
  const agg = [
    { $match: match },
    { $group: { _id: { $ifNull: ['$deviceBrand','<<NULL>>'] }, count: { $sum: 1 } } },
    { $sort: { count: -1 } }
  ];
  const rows = await col.aggregate(agg).toArray();
  rows.forEach(r => console.log(r._id, r.count));

  const appleCount = await col.countDocuments(Object.assign({}, match, { deviceBrand: 'Apple' }));
  console.log('\nDocuments with deviceBrand === Apple:', appleCount);

  if (appleCount > 0){
    console.log('\nSample Apple docs:');
    const samples = await col.find({ deviceBrand: 'Apple' }, { projection: { deviceBrand:1, deviceModel:1, userAgent:1, postal:1, _locality:1 } }).limit(sample).toArray();
    samples.forEach(s => console.log(s._id.toString(), '-', s.deviceBrand, '-', s.deviceModel, '-', s.postal || '-', s._locality || '-', (s.userAgent||'').slice(0,120).replace(/\n/g,' ')));
  } else {
    console.log('No Apple-branded documents found.');
  }

  await client.close();
}

main().catch(e=>{ console.error(e && e.stack || e); process.exit(1); });
