import { getToken } from '@vercel/connect';
import { Format, NstDataApiError, NstDataClient } from '@nstdata-ai/crawl';

// These messages are safe to display. Never log raw SDK errors or credentials.
export class CrawlExampleError extends Error {}

async function credential(): Promise<string> {
  const uid = process.env.NSTDATA_CONNECTOR?.trim();
  if (!uid || !/^[^/\s]+\/[^/\s]+$/.test(uid)) {
    throw new CrawlExampleError('Set NSTDATA_CONNECTOR to the connector UID (service/name).');
  }
  try {
    const key = await getToken(uid, { subject: { type: 'app' } });
    if (key?.trim()) return key;
  } catch {
    // Avoid exposing a service response, even when a connector is misconfigured.
  }
  throw new CrawlExampleError('Connect lookup failed. Check UID, app mode, project access and OIDC.');
}

export async function checkConnection(): Promise<void> {
  await credential();
}

// Only pass a trusted target from server-side code. Each call submits one scrape.
export async function readPage(url: string): Promise<{ markdown: string; truncated: boolean }> {
  const key = await credential();
  try {
    const client = new NstDataClient(key);
    const result = await client.submitScrapeTaskSync({ url, formats: [Format.MARKDOWN] });
    if (result.success === false || result.status !== 'completed' || !result.data) {
      throw new CrawlExampleError('Scrape did not complete. Check task history before retrying.');
    }
    // getMarkdown also resolves content stored separately by Crawl.
    const markdown = await result.data.getMarkdown();
    if (!markdown?.trim()) throw new CrawlExampleError('No Markdown returned. Check the source page.');
    return { markdown, truncated: result.data.truncated === true };
  } catch (error) {
    if (error instanceof CrawlExampleError) throw error;
    if (error instanceof NstDataApiError) {
      switch (error.statusCode) {
        case 401:
        case 403:
          throw new CrawlExampleError('Crawl access denied. Check API key and permissions.');
        case 402:
          throw new CrawlExampleError('Check your Crawl credits.');
        case 429:
          throw new CrawlExampleError('Crawl rate limit reached. Wait before retrying.');
      }
    }
    throw new CrawlExampleError('Crawl request failed. Check task history before retrying.');
  }
}
