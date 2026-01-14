// backfillUaParse.js
// Run with: node ./scripts/backfillUaParse.js

import UAParser from 'ua-parser-js';
import { getVisitorsCollection } from '../lib/mongo.js';

(async function main(){
  try {
    const col = await getVisitorsCollection();
    const cursor = col.find({});
    let updated = 0;
    while (await cursor.hasNext()) {
      const doc = await cursor.next();
      const ua = (doc.userAgent || doc.ua || '') + '';
      const parser = new UAParser(ua);
      const parsed = parser.getResult();
      const deviceModel = (doc.uaData && doc.uaData.model) || parsed.device?.model || parsed.os?.name || parsed.browser?.name || null;
      const update = { parsed, deviceLabel: deviceModel ? String(deviceModel) : null };
      await col.updateOne({ _id: doc._id }, { $set: update });
      updated++;
      if (updated % 200 === 0) console.log('updated', updated);
    }
    console.log('done, updated', updated);
    process.exit(0);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
})();
