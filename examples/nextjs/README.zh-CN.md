# 在 Vercel 上的 Next.js 网站使用 Nstdata Crawl

[English](README.md) · [返回本地教程](../../README.zh-CN.md)

这个例子给现有 Next.js App Router 项目增加一个受保护的 `POST /api/read-page` 接口。只有持有演示口令的服务端调用方才能采集固定页面 `https://example.com/`。普通访客打开网页不会触发采集。每次成功调用都使用你的 Nstdata 额度。

## 第一步　选择项目及环境

1. 按[本地教程](../../README.zh-CN.md)创建共享 API Key 连接器，先执行 `npm run check`。如果另有测试密钥，可以为预览单独建立一个连接器。
2. 在 Vercel 团队的 **Connect** 打开该连接器，在 **Projects** 中添加或编辑你的网站项目。为可信代码的测试选择 **Preview**，不要顺带开启 Production。确认有权访问 Preview 的代码都能安全使用此密钥。
3. 在同一个网站项目的 **Settings → Environment Variables** 中为 **Preview** 设置以下两个变量。

| 名称 | 内容 |
| --- | --- |
| `NSTDATA_CONNECTOR` | 从连接器详情页复制的完整 UID，例如 `api.nstdata.io/crawl-demo` |
| `CRAWL_DEMO_SECRET` | 使用密码管理器新生成的独立随机口令，至少 32 位字母数字。它只控制本例接口的访问权限。 |

Nstdata 的密钥只存入 Connect。Vercel 在部署环境自动提供项目身份，无需上传本地 `.env.local`，也不用手动设置 `VERCEL_OIDC_TOKEN`。不要给变量加 `NEXT_PUBLIC_` 前缀。

## 第二步　在现有 Next.js 项目添加接口

在网站项目根目录安装依赖，使用 Node.js 24。

```sh
npm install @vercel/connect@3.0.10 @nstdata-ai/crawl@2.0.1
```

将下表两个文件一起复制到网站项目。若网站使用 `src/app`，在目标路径前加 `src/`。已有同名路由时请改用空闲路径，并同步调整请求地址。

| 示例源文件 | 网站中的路径 |
| --- | --- |
| [route.ts](route.ts) | `app/api/read-page/route.ts` |
| [crawl.mts](../../src/crawl.mts) | `app/api/read-page/crawl.ts`，复制时改扩展名 |

按网站现有流程创建新的 Preview 部署。示例仓库本身是命令行项目，仅需把这两个文件放入已有的 Next.js 网站。环境变量修改后，需要重新部署才会生效。

## 第三步　检查效果

用有权访问 Preview 的客户端，先发一次不带接口口令的 POST。若请求到达本例，预期返回 401，且不会发起采集。若看到 Vercel 登录页，请先通过项目的部署保护验证，保留原有保护。

在可信终端里通过密码管理器将演示口令注入环境变量 `CRAWL_DEMO_SECRET`，替换下面的预览域名，再发一次请求。不要把密钥或口令写进网页代码、共享截图或提交记录。

```sh
curl -sS -X POST https://YOUR-PREVIEW-HOST/api/read-page \
  -H "Authorization: Bearer ${CRAWL_DEMO_SECRET}"
```

成功时返回 200 和 JSON，`markdown` 为网页正文，`truncated` 表示是否截断。可以在正文中查找 `documentation examples`。这里的 Bearer 口令只用于网站接口，Nstdata SDK 会另行读取 Connect 中的密钥。

| 返回结果 | 如何处理 |
| --- | --- |
| 401 | 核实 Preview 访问权限，再检查终端与项目使用的演示口令是否一致。 |
| 503 | 检查演示口令是否缺失、少于 32 位，或修改后还未重新部署。 |
| 502 | 核对 UID、项目和 Preview 授权、密钥、可用额度与任务记录，再决定是否重试。 |

测试后删除演示路由和演示口令，解除不再使用的环境关联。正式网站应使用自己的登录权限、域名白名单和限流规则。可直接复用 `readPage`，避免把采集结果当成可信 HTML 渲染。

[Vercel 项目身份](https://vercel.com/docs/connect/quickstart) · [环境变量](https://vercel.com/docs/environment-variables)
