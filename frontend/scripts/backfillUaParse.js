// backfillUaParse.js
// Run with: node ./scripts/backfillUaParse.js

import UAParser from 'ua-parser-js';

(async function main(){
  // try to auto-load .env from project root if dotenv is available
  try {
    const dotenv = await import('dotenv');
    if (dotenv && typeof dotenv.config === 'function') {
      dotenv.config();
    }
  } catch (e) {
    // dotenv not installed or failed to load; continue and rely on process.env
  }

  // parse CLI args
  const argv = process.argv.slice(2);
  let dry = false;
  let recompute = false;
  let uri = process.env.MONGODB_URI || null;
  let db = process.env.MONGODB_DB || null;
  let limit = 0;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry') dry = true;
    else if (a === '--recompute') recompute = true;
    else if (a === '--uri' && argv[i+1]) { uri = argv[i+1]; i++; }
    else if (a === '--db' && argv[i+1]) { db = argv[i+1]; i++; }
    else if (a === '--limit' && argv[i+1]) { limit = parseInt(argv[i+1], 10) || 0; i++; }
  }

  if (uri) process.env.MONGODB_URI = uri;
  if (db) process.env.MONGODB_DB = db;

  if (!process.env.MONGODB_URI || !process.env.MONGODB_DB) {
    console.error('Missing MONGODB_URI or MONGODB_DB. Either set env vars or pass --uri and --db.');
    process.exit(2);
  }

  try {
    const { getVisitorsCollection } = await import('../lib/mongo.js');
    const col = await getVisitorsCollection();
    const cursor = col.find({});
    let processed = 0;
    let updated = 0;

    const pickFromString = (s, parsedLocal, uaStr) => {
      if (!s) return null;
      const raw = s.toString();
      const low = raw.toLowerCase();
      const has = (re) => re.test(low);
      if (has(/\b(samsung|galaxy)\b/) || /sm-[a-z0-9]/i.test(low)) return 'Samsung';
      if (has(/\b(oneplus)\b/)) return 'OnePlus';
      if (has(/\b(pixel|google)\b/)) return 'Google';
      if (has(/\b(redmi|xiaomi|poco|mi)\b/)) return 'Xiaomi';
      if (has(/\b(huawei|honor)\b/)) return 'Huawei';
      if (has(/\b(moto|motorola)\b/)) return 'Motorola';
      if (has(/\b(lenovo)\b/)) return 'Lenovo';
      if (has(/\b(dell|inspiron|xps)\b/)) return 'Dell';
      if (has(/\b(hp|hewlett-packard)\b/)) return 'HP';
      if (has(/\b(asus)\b/)) return 'Asus';
      if (has(/\b(sony)\b/)) return 'Sony';
      if (has(/\b(oppo)\b/)) return 'Oppo';
      if (has(/\b(vivo)\b/)) return 'Vivo';
      if (has(/\b(realme)\b/)) return 'Realme';
      if (has(/\b(iphone|ipad|macintosh|mac os)\b/)) return 'Apple';
      if (has(/\b(apple)\b/)) {
        if (parsedLocal && parsedLocal.device && (parsedLocal.device.vendor === 'Apple' || /iphone|ipad|macintosh/i.test(uaStr || ''))) return 'Apple';
      }
      return null;
    };

    while (await cursor.hasNext()) {
      const doc = await cursor.next();
      processed++;
      const ua = (doc.userAgent || doc.ua || '') + '';
      const parser = new UAParser(ua);
      const parsed = parser.getResult();
      const deviceModel = (doc.uaData && doc.uaData.model) || parsed.device?.model || parsed.os?.name || parsed.browser?.name || null;
      let deviceLabel = deviceModel ? String(deviceModel) : null;
      // normalize deviceLabel a bit
      if (deviceLabel) {
        deviceLabel = deviceLabel.replace(/\s*Build\/.+$/i, '').replace(/\s+/g, ' ').trim();
        const compact = deviceLabel.replace(/\s+/g, '');
        if (/^[A-Z0-9]{5,}$/.test(compact)) {
          deviceLabel = parsed && parsed.os && parsed.os.name ? parsed.os.name : 'Other';
        }
      }
      // derive deviceBrand
      let deviceBrand = null;
      try {
        if (doc.uaData && Array.isArray(doc.uaData.brands)) {
          for (const b of doc.uaData.brands) {
            const brandStr = (b && (b.brand || b)) ? (b.brand || b).toString() : '';
            const cand = pickFromString(brandStr, parsed, ua);
            if (cand) { deviceBrand = cand; break; }
          }
        }
        if (!deviceBrand && parsed && parsed.device && parsed.device.vendor) {
          deviceBrand = pickFromString(parsed.device.vendor, parsed, ua) || parsed.device.vendor;
        }
        if (!deviceBrand && deviceLabel) deviceBrand = pickFromString(deviceLabel, parsed, ua) || null;
        if (!deviceBrand && ua) deviceBrand = pickFromString(ua, parsed, ua) || null;
      } catch (e) {
        // ignore
      }

      // derive deviceModel and deviceCategory
      let deviceModelField = null;
      let deviceCategory = null;
      try {
        if (doc.uaData && doc.uaData.model) deviceModelField = String(doc.uaData.model);
        else if (parsed.device && parsed.device.model) deviceModelField = String(parsed.device.model);
        else if (deviceLabel) deviceModelField = deviceLabel;

        if (parsed.device && parsed.device.type) {
          const t = (parsed.device.type || '').toLowerCase();
          if (t === 'mobile' || t === 'tablet') deviceCategory = 'mobile';
          else deviceCategory = t || 'unknown';
        } else {
          const uaLow = (ua || '').toLowerCase();
          if (/windows nt|macintosh|mac os|linux/.test(uaLow)) deviceCategory = 'pc';
          else if (/iphone|ipad|android|mobile/.test(uaLow)) deviceCategory = 'mobile';
          else deviceCategory = 'unknown';
        }
      } catch (e) {
        deviceModelField = deviceLabel || null;
        deviceCategory = null;
      }

      // If brand not detected but OS indicates Apple, preserve Apple as brand and try to set model
      if (!deviceBrand && parsed && parsed.os && /iphone|ipad|ios|mac os|macintosh/i.test(parsed.os.name || '')) {
        deviceBrand = 'Apple';
        if (!deviceModelField && parsed.device && parsed.device.model) deviceModelField = parsed.device.model;
        if (!deviceModelField && parsed.os && parsed.os.name) deviceModelField = parsed.os.name;
      }

      // If deviceBrand indicates LG but UA looks like desktop, mark as PC
      if (deviceBrand && /lg/i.test(deviceBrand)) {
        const uaLow = (ua || '').toLowerCase();
        if (/windows nt|macintosh|mac os|linux/.test(uaLow)) deviceCategory = 'pc';
      }

      const updateDoc = { parsed, deviceLabel: deviceLabel || null, deviceBrand: deviceBrand || null, deviceModel: deviceModelField || null, deviceCategory: deviceCategory || null };
      // If recompute mode, only update when deviceBrand has changed
      let shouldUpdate = true;
      if (recompute) {
        const old = doc.deviceBrand || null;
        // If newly derived brand is null, preserve the old brand (don't erase existing values)
        const neu = (deviceBrand !== null && deviceBrand !== undefined) ? deviceBrand : old;
        shouldUpdate = (old !== neu);
      }

      if (dry) {
        if (processed <= 200 && (!recompute || (recompute && shouldUpdate))) {
          console.log('DRY:', doc._id, 'oldBrand:', doc.deviceBrand || null, 'newBrand:', updateDoc.deviceBrand || null);
        }
      } else {
        if (shouldUpdate) {
          const res = await col.updateOne({ _id: doc._id }, { $set: updateDoc });
          if (res.modifiedCount) updated++;
        }
      }

      if (processed % 200 === 0) console.log('processed', processed, 'updated', updated);
      if (limit && processed >= limit) break;
    }

    console.log(dry ? 'dry-run complete' : 'done, updated', updated, 'processed', processed);
    process.exit(0);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
})();
