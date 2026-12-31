# Use Nstdata Crawl in a Next.js app on Vercel

[简体中文](README.zh-CN.md) · [Local setup](../../README.md)

Add a protected `POST /api/read-page` handler to an existing Next.js App Router project. A server-side caller with the demo secret can read the fixed page `https://example.com/`. Visiting the site does not trigger a scrape. Each successful call uses Nstdata credits.

## 1. Choose the project and environment

1. Follow the [local guide](../../README.md) to set up a shared API Key connector and run `npm run check`. Consider a dedicated connector with a separate test key for Preview.
2. Open your team's connector in **Connect**. Under **Projects**, add or edit the website project. Grant **Preview** access for trusted test code and leave Production disabled. Confirm that all code with access to the Preview environment can be trusted with the key.
3. In that website project, open **Settings → Environment Variables** and set both variables for **Preview**.

| Name | Value |
| --- | --- |
| `NSTDATA_CONNECTOR` | The complete UID from the connector details, e.g. `api.nstdata.io/crawl-demo` |
| `CRAWL_DEMO_SECRET` | A separate random secret of at least 32 alphanumeric characters from a password manager. This controls access to the demo endpoint only. |

Keep the Nstdata key in Connect. Vercel supplies the project identity automatically on deployment. Keep your local `.env.local` file off the server, leave `VERCEL_OIDC_TOKEN` to Vercel and avoid `NEXT_PUBLIC_` prefixes.

## 2. Add the route to your existing Next.js app

Install the dependencies from the root of the website project using Node.js 24.

```sh
npm install @vercel/connect@3.0.10 @nstdata-ai/crawl@2.0.1
```

Copy both files into your site. If your project uses `src/app`, prepend `src/` to each destination. If the route already exists, choose an unused path and update the request URL below.

| Sample file | Destination in your app |
| --- | --- |
| [route.ts](route.ts) | `app/api/read-page/route.ts` |
| [crawl.mts](../../src/crawl.mts) | `app/api/read-page/crawl.ts`, changing the extension when copying |

Create a new Preview deployment using your normal workflow. The example repository is a CLI project. Only the two files above belong in the existing Next.js app. Redeploy after changing environment variables.

## 3. Check the response

Use a client authorized to access the preview. First send a POST without the demo secret. If it reaches the example handler, expect 401 and no scrape. If you see the Vercel sign-in page, authenticate through the project's existing deployment protection first.

Use a password manager to load the same `CRAWL_DEMO_SECRET` into a trusted terminal's environment. Replace the preview hostname below. Keep credentials out of browser code, screenshots and version control.

```sh
curl -sS -X POST https://YOUR-PREVIEW-HOST/api/read-page \
  -H "Authorization: Bearer ${CRAWL_DEMO_SECRET}"
```

Expect HTTP 200 and JSON containing `markdown` and `truncated`. Look for `documentation examples` in the page body. The Bearer secret authenticates the caller to this demo endpoint. The Nstdata client separately uses the key retrieved from Connect.

| Status | What to check |
| --- | --- |
| 401 | Verify Preview access and compare the demo secret in your terminal with the one in the website project. |
| 503 | Check for a missing or short demo secret, or an old deployment that predates the change. |
| 502 | Verify the UID, Preview project link, key, credits and task history before retrying. |

After testing, remove the demo route, demo secret and unused environment links. For production, reuse `readPage` behind your own access controls, allowed domains and rate limits. Treat scraped content as untrusted when rendering it.

[Vercel project identity](https://vercel.com/docs/connect/quickstart) · [Environment variables](https://vercel.com/docs/environment-variables)
