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
const rawSiteInput = (process.env.SITEMAP_SITE_URL || 'https://aheadterra.com').trim();

function normalizeSiteProperty(siteInput) {
  if (!siteInput) {
    return 'https://aheadterra.com';
  }
  return siteInput.replace(/\/$/, '');
}

function buildSitemapUrl(siteProperty, sitemapUrlInput) {
  const explicit = (sitemapUrlInput || '').trim();
  if (explicit) {
    if (/^https?:\/\//i.test(explicit)) {
      return explicit;
    }
    return `https://${explicit.replace(/^\/+/, '')}`;
  }

  if (/^https?:\/\//i.test(siteProperty)) {
    return `${siteProperty}/sitemap.xml`;
  }

  const domain = siteProperty.replace(/^sc-domain:/i, '').replace(/^\/+|\/+$/g, '');
  return `https://${domain}/sitemap.xml`;
}

const SITE_URL = normalizeSiteProperty(rawSiteInput);
const SITEMAP_URL = buildSitemapUrl(SITE_URL, process.env.SITEMAP_URL);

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

    // Try submitting using the provided site property. If that fails with a permission error
    // and the configured property is a full URL, also try the domain property form `sc-domain:example.com`.
    const candidates = [];
    // Prefer explicit SITE_URL as provided.
    candidates.push(SITE_URL);
    // if SITE_URL looks like a URL (starts with http), add the domain property form
    try {
      const urlMatch = SITE_URL.match(/^https?:\/\/(.+)$/i);
      if (urlMatch) {
        const domain = urlMatch[1].replace(/\/$/, '');
        // URL-prefix properties are often configured with a trailing slash.
        candidates.push(`${SITE_URL}/`);
        candidates.push(`sc-domain:${domain}`);
      } else if (!SITE_URL.startsWith('sc-domain:')) {
        // if user provided just a domain like 'aheadterra.com', try the domain property
        candidates.push(`sc-domain:${SITE_URL}`);
      }
    } catch (e) {
      // ignore and proceed with provided SITE_URL
    }

    let submitted = false;
    const uniqueCandidates = [...new Set(candidates)];

    for (const candidate of uniqueCandidates) {
      try {
        console.log('Attempting sitemap submit for site property:', candidate, 'with sitemap:', SITEMAP_URL);
        await webmasters.sitemaps.submit({ siteUrl: candidate, feedpath: SITEMAP_URL });
        console.log('Sitemap submitted successfully for property:', candidate);
        submitted = true;
        break;
      } catch (submitErr) {
        console.warn('Sitemap submit failed for property:', candidate, '-', submitErr.message || submitErr);
        // if permission error, continue to next candidate; otherwise rethrow
        const msg = String(submitErr && (submitErr.message || submitErr));
        if (!/sufficient permission/i.test(msg)) {
          throw submitErr;
        }
      }
    }

    if (!submitted) {
      throw new Error('All sitemap submit attempts failed due to insufficient permissions or other errors.');
    }
  } catch (err) {
    console.error('Failed to submit sitemap:', err.message || err);
    process.exit(3);
  }
}

submit();
