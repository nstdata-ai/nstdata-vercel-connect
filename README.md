<p align="center">
  <img src="./assets/nstdata-mark.png" width="100" height="100" alt="Nstdata">
</p>

<h1 align="center">Nstdata&nbsp;Crawl × Vercel&nbsp;Connect</h1>

<p align="center">
  <strong>English</strong> · <a href="./README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <a href="https://www.nstdata.io/scraping">Website</a> ·
  <a href="https://docs.nstdata.io/docs/crawl">API Docs</a> ·
  <a href="https://app.nstdata.io/settings/account">Get an API Key</a>
</p>

Turn a web page into Markdown with Nstdata Crawl. This example uses a Vercel project's identity to read a shared API key on the server. It runs locally with Vercel's built-in **API Key** connector. You can get started without a deployment or a branded directory entry.

**Already have a website on Vercel?** [Add a protected Next.js endpoint and test it in Preview](./examples/nextjs/README.md).

| Goal | Run in the example directory | Services contacted |
| --- | --- | --- |
| Preview the output | `npm run demo` | None. Uses a sample response |
| Check project access to the key | `npm run check` | Vercel Connect only |
| Read a live web page | `npm run scrape` | Vercel Connect and Nstdata Crawl |

## 1. Try the offline demo

Use Node.js 24 and npm. Clone this repository or open the extracted ZIP and start at `npm ci`. The offline demo needs no credentials.

```sh
git clone https://github.com/nstdata-ai/nstdata-vercel-connect.git
cd nstdata-vercel-connect
npm ci
npm run demo
```

Look for `# Offline demo`. Once dependencies are installed, the demo and tests work offline. Run `npm test` to check requests and error handling, and `npm run typecheck` to check TypeScript types.

## 2. Set up a development project and a key

Sign in from this directory. Select the target team and link a dedicated development project. You can choose an existing project or create an empty one when prompted.

```sh
npx vercel@69.12.0 login
npx vercel@69.12.0 link
```

Use a dedicated test key with Crawl access. Find your personal key in [Nstdata Settings → Account](https://app.nstdata.io/settings/account) or manage team member keys under [Members](https://app.nstdata.io/members). Check your balance and [Crawl pricing](https://www.nstdata.io/pricing/crawl) before making a live request.

## 3. Give the project access through Connect

In the Vercel dashboard, select the same team and open **Connect → Browse Connectors → API Key**. Choose the generic API Key connector.

| Field | Value |
| --- | --- |
| Service | `api.nstdata.io`, the hostname only |
| Name | `crawl-demo` |
| Key ownership | **Shared API Keys** for one application-wide credential in `app` mode |
| Key | Paste the raw Nstdata key here only. Omit any `Bearer` prefix. |

Select **Create Connector**. Under **Projects**, choose **Connect Project**, select your test project and grant access to **Development** only. Creating a connector from a project page can automatically link Production, Preview and Development. Edit that link before testing.

Copy the connector **UID** shown by Vercel, for example `api.nstdata.io/crawl-demo`. If yours says `api-key/crawl-demo`, use that exact value. The UID includes both the service identifier and the connector name.

## 4. Verify access locally

Check for existing local configuration before writing these files. Use a dedicated project because `env pull` downloads the project's development variables.

```sh
cp .env.example .env
npx vercel@69.12.0 env pull .env.local --environment=development
```

Edit `.env` and replace the example with the UID you copied. The scripts also read `VERCEL_OIDC_TOKEN`, a short-lived Vercel project credential in `.env.local`. Keep the Nstdata key out of both files.

```dotenv
NSTDATA_CONNECTOR=api.nstdata.io/crawl-demo
```

```sh
npm run check
```

`Connect OK. No Crawl request sent.` means the project retrieved a nonempty value. This check cannot verify whether Nstdata accepts the key or whether you have credits. Live token requests count toward [Vercel Connect usage](https://vercel.com/docs/connect/pricing).

## 5. Read a live page

```sh
npm run scrape
```

This submits one single-page scrape of [example.com](https://example.com/) and uses Nstdata credits. Compare the printed Markdown with a paragraph on the source page, such as the phrase `documentation examples`. The browser tab title may be absent from the body. A `Partial result` warning means the content was truncated.

## Use it in your own server-side project

In a Node.js project configured for Connect, run `npm install @vercel/connect@3.0.10 @nstdata-ai/crawl@2.0.1`. Save the snippet below as `read-page.mts`. With the same environment files, run `node --env-file=.env --env-file=.env.local read-page.mts`. This submits a live scrape as well. You can also reuse [readPage](./src/crawl.mts) directly and skip the extra request.

```ts
import { getToken } from '@vercel/connect';
import { Format, NstDataClient } from '@nstdata-ai/crawl';

try {
  const uid = process.env.NSTDATA_CONNECTOR?.trim();
  if (!uid) throw new Error('Missing connector UID');

  const key = await getToken(uid, { subject: { type: 'app' } });
  if (!key?.trim()) throw new Error('Missing credential');

  const client = new NstDataClient(key);
  const result = await client.submitScrapeTaskSync({
    url: 'https://example.com/',
    formats: [Format.MARKDOWN],
  });
  if (result.success === false || result.status !== 'completed' || !result.data) {
    throw new Error('Scrape did not complete');
  }
  const markdown = await result.data.getMarkdown();
  if (!markdown?.trim()) throw new Error('Empty Markdown');
  if (result.data.truncated) console.warn('Partial result');
  console.log(markdown);
} catch {
  console.error('Check project access, Crawl credits and task history.');
  process.exitCode = 1;
}
```

For this connector, `getToken` returns the raw API key. The SDK sends it to Crawl in the `x-api-key` header. `getMarkdown()` handles both inline content and content retrieved from storage. Keep this code on the server. Never send the key, the client instance or raw exceptions to the browser. All users of this application share the same credit balance. Only scrape pages you have permission to access. Authenticate callers, restrict target domains and limit requests before exposing an endpoint.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| `Set NSTDATA_CONNECTOR` | Copy the full UID to `.env`. Check for a shell variable that overrides it. |
| `Connect lookup failed` | Verify the team, project, Development link, shared key mode and UID. Repeat the `env pull` command in step 4 if the project credential expired. |
| `Crawl access denied` or a credits warning | Check for a revoked key, missing Crawl access or a low balance. Rotate keys in Connect. |
| Rate limit, timeout or unfinished task | Check task history in Nstdata before resubmitting. The script never resubmits automatically. |
| Empty or partial Markdown | Check the source for extractable text and inspect the task result before treating it as a complete page. |

After testing, remove unused project links in Connect and revoke any disposable test keys. Keep `.env`, `.env.local` and `.vercel/` out of source control. The example [.gitignore](./.gitignore) excludes them.

[CLI entry point](./src/cli.mts) · [Crawl API](https://docs.nstdata.io/docs/crawl/workflow) · [API key connectors](https://vercel.com/docs/connect/concepts/api-key) · [Vercel project identity and environment](https://vercel.com/docs/connect/quickstart)
