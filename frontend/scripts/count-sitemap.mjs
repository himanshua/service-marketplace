// Import the sitemap module relative to this script using import.meta.url
const sitemapModule = await import(new URL('../app/sitemap.js', import.meta.url).href);
const sitemap = sitemapModule.default;
if (typeof sitemap !== 'function') {
  console.error('sitemap export is not a function');
  process.exit(1);
}
try {
  const entries = await sitemap();
  if (Array.isArray(entries)) {
    console.log('Total sitemap entries:', entries.length);
    // print first 20 URLs
    entries.slice(0, 20).forEach((e, i) => console.log(i + 1, e.url));
    // check for /10
    const has10 = entries.some((e) => e.url.endsWith('/10'));
    console.log('/10 present in sitemap:', has10);
  } else {
    console.error('sitemap() did not return an array');
    process.exit(2);
  }
} catch (err) {
  console.error('Error while generating sitemap:', err);
  process.exit(3);
}
