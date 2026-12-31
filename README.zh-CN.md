<p align="center">
  <img src="./assets/nstdata-banner.png" width="960" alt="Nstdata — Power AI Agent with Internet Data">
</p>

<h1 align="center">Nstdata&nbsp;Crawl × Vercel&nbsp;Connect</h1>

<p align="center">
  在 Vercel 应用中把网页转成 Markdown，用于搜索、摘要和 AI 问答。<br>由 Vercel Connect 管理密钥，Nstdata Crawl 负责采集正文。
</p>

<p align="center">
  <a href="https://app.nstdata.io/settings/account"><img src="./assets/key-zh.svg" alt="获取 API Key"></a>
  <a href="https://docs.nstdata.io/docs/crawl"><img src="./assets/docs-zh.svg" alt="API 文档"></a>
  <a href="https://www.nstdata.io/scraping"><img src="./assets/site-zh.svg" alt="官网"></a>
</p>

<p align="center">
  <a href="./README.md">English</a> · <strong>简体中文</strong>
</p>

> [!NOTE]
> **Vercel 正在审核 Nstdata Crawl 官方连接器。** 你可以先在 **Connect → Browse Connectors** 中选择通用 **API Key** 连接器，按下方步骤接入。官方连接器上架后，我们会更新本教程。

## 1. 快速开始

**先看采集效果**　使用 Node.js 24 和 npm 运行离线示例，无需登录或消耗额度。已有网站可直接查看 [Next.js 接入教程](./examples/nextjs/README.zh-CN.md)。

```sh
git clone https://github.com/nstdata-ai/nstdata-vercel-connect.git
cd nstdata-vercel-connect
npm ci
npm run demo
```

看到 `# Offline demo` 即可。安装依赖后，演示和测试都可以离线运行。可运行 `npm test` 检查请求和异常处理，运行 `npm run typecheck` 检查 TypeScript 类型。

## 2. 准备开发项目和密钥

下面使用 Vercel 内置的 **API Key** 连接器。可以先在本机验证，无需部署网站。

在这个目录登录 Vercel，选择目标团队，再关联一个独立的开发项目。已有项目可直接选择，也可按提示新建空项目。

```sh
npx vercel@69.12.0 login
npx vercel@69.12.0 link
```

使用有 Crawl 权限的专用测试密钥。个人密钥在 [Nstdata 的 Settings → Account](https://app.nstdata.io/settings/account) 中查看，团队成员密钥在 [Members](https://app.nstdata.io/members) 中管理。发起真实采集前请确认[可用额度和计费方式](https://www.nstdata.io/pricing/crawl)。

## 3. 让项目通过 Connect 使用密钥

在 Vercel 控制台切换到刚才的团队，打开 **Connect → Browse Connectors → API Key**。选择通用 API Key 连接器，按下表填写。

| 字段 | 示例或选择 |
| --- | --- |
| Service | `api.nstdata.io`，只填主机名 |
| Name | `crawl-demo` |
| 密钥归属 | **Shared API Keys**，对应 `app` 模式，同一应用共享一把密钥 |
| Key | 只在这里粘贴密钥原文，去掉任何 `Bearer` 前缀 |

选择 **Create Connector**。在连接器的 **Projects** 中，通过 **Connect Project** 关联刚才的项目，只勾选 **Development**。从项目页创建时可能已自动关联 Production、Preview 和 Development，请编辑关联范围再测试。

复制创建后的 **UID**。例如 `api.nstdata.io/crawl-demo`。如果看到的是 `api-key/crawl-demo`，就使用这个完整值。名称、主机名或 Key 单独都不能作为 UID。

## 4. 在本机验证连接

确认当前目录没有需要保留的同名配置，再执行以下命令。`env pull` 会下载项目的开发环境变量，请使用独立测试项目。

```sh
cp .env.example .env
npx vercel@69.12.0 env pull .env.local --environment=development
```

打开 `.env`，将下行右侧换成实际 UID。`.env.local` 中的 `VERCEL_OIDC_TOKEN` 是 Vercel 签发的临时项目凭据，由脚本自动读取。两个文件里都无需手填 Nstdata 密钥。

```dotenv
NSTDATA_CONNECTOR=api.nstdata.io/crawl-demo
```

```sh
npm run check
```

看到 `Connect OK. No Crawl request sent.` 表示项目已取到非空凭据。此时还没有验证密钥是否有效或账户是否有余额。真实取密钥请求按 [Vercel Connect 的规则](https://vercel.com/docs/connect/pricing)计量。

## 5. 采集网页并检查正文

```sh
npm run scrape
```

这一步会向 Crawl 提交一次 [example.com](https://example.com/) 单页采集，会消耗 Nstdata 额度。终端显示 Markdown 正文，可以与网页段落核对，例如查找 `documentation examples`。浏览器标签页里的标题可能不会出现在正文中。若看到 `Partial result`，返回的内容已被截断。

## 在自己的服务端项目中使用

在已配置 Connect 的 Node.js 项目内安装 `npm install @vercel/connect@3.0.10 @nstdata-ai/crawl@2.0.1`。将以下代码保存为 `read-page.mts`，在相同环境配置下运行 `node --env-file=.env --env-file=.env.local read-page.mts`。这也是一次真实采集。已跑过示例的开发者可以直接复用 [readPage](./src/crawl.mts)，无需重复请求。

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

`getToken` 在这里返回原始密钥，SDK 通过 `x-api-key` 把它交给 Crawl。`getMarkdown()` 同时处理直接返回的正文和需要单独读取的正文。只在服务端运行。不要把密钥、客户端实例或原始异常发送到浏览器。应用共享同一账户额度，换成自己的网址时只使用有权采集的页面。若对外提供接口，请先验证调用者身份，限制目标域名和调用频率。

## 排查问题

| 现象 | 处理方式 |
| --- | --- |
| `Set NSTDATA_CONNECTOR` | 从控制台复制完整 UID 到 `.env`，检查终端中是否有同名变量覆盖了它。 |
| `Connect lookup failed` | 检查团队、项目、Development 授权、共享模式和 UID。临时凭据过期时重新执行第 4 步的 `env pull`。 |
| `Crawl access denied` 或额度提醒 | 检查密钥是否已撤销、是否有 Crawl 权限和剩余额度。换密钥时在 Connect 更新。 |
| 限流、超时或任务未完成 | 先查看 Nstdata 任务记录，避免重复提交。脚本不会自动重新提交。 |
| 没有 Markdown 或正文截断 | 核对源页有没有可提取的正文，检查任务结果，避免将部分内容当成完整页面。 |

完成测试后，在 Connect 中解除不再需要的项目关联，撤销不用的专用测试密钥。不要提交 `.env`、`.env.local` 或 `.vercel/`。本示例的 [.gitignore](./.gitignore) 已排除这些路径。

[命令行入口](./src/cli.mts) · [Crawl API](https://docs.nstdata.io/docs/crawl/workflow) · [API Key 连接器](https://vercel.com/docs/connect/concepts/api-key) · [Vercel 项目身份与环境](https://vercel.com/docs/connect/quickstart)
