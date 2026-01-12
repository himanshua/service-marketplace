import https from 'https';
import fs from 'fs';

const url = 'https://aheadterra.com/tarot';

https.get(url, (res) => {
  let s = '';
  res.on('data', (c) => s += c);
  res.on('end', () => {
    const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
    let m;
    let i = 0;
    if (!fs.existsSync('tmp-jsonld')) fs.mkdirSync('tmp-jsonld');
    while ((m = re.exec(s)) !== null) {
      i++;
      const block = m[1].trim();
      const fn = `tmp-jsonld/jsonld-block-${i}.json`;
      fs.writeFileSync(fn, block, 'utf8');
      let containsFAQ = /"@type"\s*:\s*"FAQPage"/i.test(block);
      let topType = null;
      try {
        const parsed = JSON.parse(block);
        topType = parsed['@type'] || null;
      } catch (e) {
        // ignore parse errors
      }
      console.log(`Wrote ${fn} (length=${block.length}) containsFAQ=${containsFAQ} topType=${topType}`);
    }
    console.log(`Found ${i} JSON-LD blocks`);
  });
}).on('error', (e) => console.error(e));
