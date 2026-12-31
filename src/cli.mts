import { checkConnection, CrawlExampleError, readPage } from './crawl.mts';

try {
  const [command, ...args] = process.argv.slice(2);
  if (args.length || !['check', 'scrape'].includes(command)) {
    throw new CrawlExampleError('Usage: npm run check | npm run scrape');
  }
  if (command === 'check') {
    await checkConnection();
    console.log('Connect OK. No Crawl request sent.');
  } else {
    const { markdown, truncated } = await readPage('https://example.com/');
    if (truncated) console.warn('Partial result: the page was truncated.');
    console.log(markdown);
  }
} catch (error) {
  console.error(error instanceof CrawlExampleError ? error.message : 'Unexpected error.');
  process.exitCode = 1;
}
