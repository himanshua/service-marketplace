#!/usr/bin/env node
// clearAppleWindows.js
// Usage: node scripts/clearAppleWindows.js [--dry] [--uri <mongoUri>] [--db <dbName>]

async function main(){
  const argv = process.argv.slice(2);
  let dry = false;
  let uri = process.env.MONGODB_URI || null;
  let db = process.env.MONGODB_DB || null;
  let aggressive = false;
  for (let i=0;i<argv.length;i++){
    const a = argv[i];
    if (a === '--dry') dry = true;
    else if (a === '--uri' && argv[i+1]) { uri = argv[i+1]; i++; }
    else if (a === '--db' && argv[i+1]) { db = argv[i+1]; i++; }
    else if (a === '--aggressive') { aggressive = true; }
  }

  if (uri) process.env.MONGODB_URI = uri;
  if (db) process.env.MONGODB_DB = db;

  if (!process.env.MONGODB_URI || !process.env.MONGODB_DB) {
    console.error('Missing MONGODB_URI or MONGODB_DB. Set env or pass --uri/--db');
    process.exit(2);
  }

  try {
    const { MongoClient } = await import('mongodb');
    const client = new MongoClient(process.env.MONGODB_URI, { useUnifiedTopology: true });
    await client.connect();
    const database = client.db(process.env.MONGODB_DB);
    const col = database.collection('visitors');

    // Clearing rules:
    // A) deviceBrand === 'Apple' but UA indicates Windows
    // B) deviceBrand === 'Apple' but deviceModel is likely bogus: single-letter 'K' or starts with 'K'
    // C) (aggressive) deviceBrand === 'Apple' but UA contains no Apple evidence (iphone/ipad/ipod/mac/os/ios)
    const ruleWindows = { deviceBrand: 'Apple', userAgent: /windows/i };
    const ruleKmodel = { deviceBrand: 'Apple', deviceModel: { $regex: /^k(\b|\s|\d)/i } };
    const ruleNoAppleUA = { deviceBrand: 'Apple', userAgent: { $not: /iphone|ipad|ipod|macintosh|mac os|ios/i } };

    const ors = [ruleWindows, ruleKmodel];
    if (aggressive) ors.push(ruleNoAppleUA);
    const combined = { $or: ors };

    if (dry) {
      const count = await col.countDocuments(combined);
      console.log('DRY: matching documents (combined):', count);
      // show up to 10 sample docs for inspection
      const samples = await col.find(combined, { projection: { userAgent: 1, deviceBrand:1, deviceModel:1 } }).limit(10).toArray();
      samples.forEach(s => {
        console.log('DRY SAMPLE:', s._id.toString(), '-', s.deviceBrand, '-', s.deviceModel, '-', (s.userAgent||'').slice(0,120).replace(/\n/g,' '));
      });
    } else {
      const res = await col.updateMany(combined, { $unset: { deviceBrand: 1, deviceModel: 1 } });
      console.log('modified', res.modifiedCount);
    }

    await client.close();
    process.exit(0);
  } catch (e) {
    console.error(e && e.stack ? e.stack : e);
    process.exit(1);
  }
}

main();
