// Next.js App Router. Copy src/crawl.mts beside this file as crawl.ts.
import { readPage } from './crawl';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const secret = process.env.CRAWL_DEMO_SECRET?.trim();
  if (!secret || secret.length < 32) {
    return Response.json({ error: 'Demo disabled' }, { status: 503 });
  }
  if (request.headers.get('authorization') !== 'Bearer ' + secret) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // A fixed target prevents callers from selecting arbitrary URLs.
    const page = await readPage('https://example.com/');
    return Response.json(page, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ error: 'Could not read the page' }, { status: 502 });
  }
}
