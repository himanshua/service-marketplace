#!/usr/bin/env node
// findKany.js
// Usage: node scripts/findKany.js [--sample 10]

(async ()=>{
  try { const dotenv = await import('dotenv'); if (dotenv && typeof dotenv.config === 'function') dotenv.config(); } catch(e){}
  const { MongoClient } = await import('mongodb');
  const argv = process.argv.slice(2);
  let sample = 10;
  for (let i=0;i<argv.length;i++) if (argv[i]==='--sample' && argv[i+1]) { sample = parseInt(argv[i+1],10)||10; i++; }
  const uri = process.env.MONGODB_URI; const db = process.env.MONGODB_DB;
  if (!uri || !db) { console.error('Missing MONGODB_URI or MONGODB_DB'); process.exit(2); }
  const client = new MongoClient(uri);
  await client.connect();
  const col = client.db(db).collection('visitors');

  const filter = { $or: [ { deviceModel: { $regex: '^k(\\b|\\s|\\d)', $options: 'i' } }, { deviceLabel: { $regex: '^k(\\b|\\s|\\d)', $options: 'i' } } ] };
  const count = await col.countDocuments(filter);
  console.log('K-prefixed count:', count);
  const samples = await col.find(filter, { projection: { deviceBrand:1, deviceModel:1, deviceLabel:1, userAgent:1, postal:1, _locality:1 } }).limit(sample).toArray();
  samples.forEach(s => console.log(s._id.toString(), '-', s.deviceBrand||'-', '-', s.deviceModel||'-', '-', s.deviceLabel||'-', '-', s.postal||'-', s._locality||'-', (s.userAgent||'').slice(0,120).replace(/\n/g,' ')));
  await client.close();
})();
