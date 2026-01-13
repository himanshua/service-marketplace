import { google } from 'googleapis';

// This script submits your sitemap to Google Search Console using OAuth2 credentials.
// Required environment variables (configure as CI secrets):
// - GOOGLE_CLIENT_ID
// - GOOGLE_CLIENT_SECRET
// - GOOGLE_REFRESH_TOKEN
// Optional:
// - SITEMAP_SITE_URL (defaults to https://aheadterra.com)
// - SITEMAP_URL (defaults to `${SITEMAP_SITE_URL}/sitemap.xml`)

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const REFRESH_TOKEN = process.env.GOOGLE_REFRESH_TOKEN;
const SITE_URL = (process.env.SITEMAP_SITE_URL || 'https://aheadterra.com').replace(/\/$/, '');
const SITEMAP_URL = process.env.SITEMAP_URL || `${SITE_URL}/sitemap.xml`;

if (!CLIENT_ID || !CLIENT_SECRET || !REFRESH_TOKEN) {
  console.error('Missing Google OAuth environment variables. Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REFRESH_TOKEN.');
  process.exit(2);
}

async function submit() {
  try {
    const oauth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET);
    oauth2Client.setCredentials({ refresh_token: REFRESH_TOKEN });

    // Log the authenticated account email to help debug permission issues
    try {
      const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
      const me = await oauth2.userinfo.get();
      console.log('Authenticated Google account:', me.data.email || me.data.id || JSON.stringify(me.data));
    } catch (infoErr) {
      console.warn('Unable to fetch authenticated user info:', infoErr.message || infoErr);
    }

    const webmasters = google.webmasters({ version: 'v3', auth: oauth2Client });

    console.log('Submitting sitemap:', SITEMAP_URL, 'for site:', SITE_URL);
    await webmasters.sitemaps.submit({ siteUrl: SITE_URL, feedpath: SITEMAP_URL });
    console.log('Sitemap submitted successfully');
  } catch (err) {
    console.error('Failed to submit sitemap:', err.message || err);
    process.exit(3);
  }
}

submit();
