import type { VercelRequest, VercelResponse } from '@vercel/node';
import { assertPublicHostname, getTimeoutMs } from './_lib/network.js';

interface KevItem {
  cveID: string;
  vendorProject: string;
  product: string;
  vulnerabilityName: string;
  dateAdded: string;
  shortDescription: string;
  requiredAction: string;
  dueDate: string;
  knownRansomwareCampaignUse?: string;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' });
  }

  const feedUrl =
    process.env.CISA_KEV_FEED_URL ||
    'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json';

  try {
    const parsedFeedUrl = new URL(feedUrl);
    if (parsedFeedUrl.protocol !== 'https:') {
      throw new Error('INVALID_FEED_PROTOCOL');
    }
    await assertPublicHostname(parsedFeedUrl.hostname);

    const response = await fetch(parsedFeedUrl.toString(), {
      signal: AbortSignal.timeout(getTimeoutMs()),
      headers: {
        Accept: 'application/json',
        'User-Agent': 'CyberShield360-ThreatFeedReader/1.0',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP_${response.status}`);
    }

    const json = (await response.json()) as {
      title?: string;
      catalogVersion?: string;
      dateReleased?: string;
      count?: number;
      vulnerabilities?: KevItem[];
    };

    const items = Array.isArray(json.vulnerabilities) ? json.vulnerabilities.slice(0, 15) : [];

    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600');
    return res.status(200).json({
      source: 'CISA Known Exploited Vulnerabilities (KEV) Catalog',
      sourceUrl: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog',
      catalogVersion: json.catalogVersion || 'Unknown',
      dateReleased: json.dateReleased || null,
      totalCount: json.count || items.length,
      fetchedAt: new Date().toISOString(),
      items: items.map((v) => ({
        cveID: v.cveID,
        vendorProject: v.vendorProject,
        product: v.product,
        vulnerabilityName: v.vulnerabilityName,
        dateAdded: v.dateAdded,
        shortDescription: v.shortDescription,
        requiredAction: v.requiredAction,
        dueDate: v.dueDate,
        knownRansomwareCampaignUse: v.knownRansomwareCampaignUse || 'Unknown',
      })),
    });
  } catch {
    return res.status(502).json({
      error: 'Unable to fetch the live CISA KEV external feed right now.',
      code: 'FEED_UNAVAILABLE',
    });
  }
}
