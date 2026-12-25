# 开发与运行指南

## 环境要求

- Node.js 22+
- pnpm `10.33.0`

```bash
corepack enable
corepack prepare pnpm@10.33.0 --activate
pnpm install
```

## 环境变量模式

`vite.config.ts` 设置 `envDir: 'env'`：

- `daily`（`env/.env.daily`）：默认开发模式，端口 `8081`，API 前缀 `/api`。
- `pre`（`env/.env.pre`）：端口 `8082`，API 前缀 `/pre-api`。
- `prod`（`env/.env.prod`）：端口 `8083`，API 前缀 `/prod-api`。

关键变量：`VITE_PORT`、`VITE_APP_TITLE`、`VITE_BASE_URL`、`VITE_API_DOMAIN_PREFIX`、`VITE_API_SERVER_DOMAIN`、`VITE_API_SERVER_DOMAIN_PREFIX`。

## 开发、检查、构建与预览

```bash
pnpm dev             # vite --mode daily
pnpm dev:pre         # vite --mode pre
pnpm dev:prod        # vite --mode prod

pnpm typecheck       # tsc -b
pnpm lint            # eslint .
pnpm lint:ci         # eslint . --max-warnings 0
pnpm test            # vitest run
pnpm format          # pretty-quick --staged（仅格式化暂存文件）

pnpm build           # tsc -b && vite build --mode daily
pnpm build:pre       # tsc -b && vite build --mode pre
pnpm build:prod      # tsc -b && vite build --mode prod
pnpm check           # pnpm lint:ci && pnpm build:prod（不含测试）

pnpm preview         # 按 mode 预览 dist/
pnpm preview:pre
pnpm preview:prod
```

说明：无全仓 format 脚本，`pnpm format` 仅作用于暂存文件。

## CI、Hooks 与提交工具

- `.github/workflows/quality.yml`：在 PR 和推送 `main`/`master` 时执行 `pnpm lint:ci`、`pnpm test`、`pnpm build:prod`。
- `.github/workflows/docker-build.yml`：推送 `v*` tag 时构建并推送镜像 `xcy960815/study-java-react`。
- `lint-staged`（`.husky/pre-commit`）：对暂存的 `js/ts/tsx/vue` 执行 `eslint --fix` 和 `prettier --write`。
- `pnpm commit`：启动 Commitizen（`cz-customizable`）。

## Docker

```bash
docker build -t study-java-react .
docker run -p 8080:80 study-java-react
```

Dockerfile 使用 Node 22 构建并由 Nginx 托管 `dist/`（含 SPA history fallback）。

## 本地联调提示

- 真实接口联调需后端运行在 `VITE_API_SERVER_DOMAIN` 指向地址。
- 认证页需通过登录写入 token，否则守卫重定向至 `/login`。
