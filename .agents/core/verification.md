# 验证规则

按改动风险选择最小充分验证；通过且无未解决风险时停止扩展。

## 命令清单（来自 `package.json`）

```bash
pnpm typecheck     # tsc -b
pnpm lint          # eslint .
pnpm lint:ci       # eslint . --max-warnings 0
pnpm test          # vitest run（单次运行全部测试）
pnpm build:prod    # tsc -b && vite build --mode prod
pnpm check         # pnpm lint:ci && pnpm build:prod（不含测试）
```

CI 等价验证命令：

```bash
pnpm lint:ci && pnpm test && pnpm build:prod
```

定向运行单个测试：

```bash
pnpm exec vitest run src/utils/order-workflow.test.ts
```

## 现有测试说明

Vitest 5 使用独立 `vitest.config.ts`（`jsdom` 环境，显式 `@ -> ./src` 别名，不加载 Vite 构建插件）。测试文件须显式导入 `describe`/`it`/`expect`/`vi` from `'vitest'`（无全局测试类型，`tsc -b` 会校验）。

当前主要测试覆盖：

- 路由与会话：`src/App.test.tsx`、`src/router/ensure-dynamic-routes.test.ts`、`src/router/ensure-dynamic-routes.strict-mode.test.ts`、`src/router/route-patches.test.ts`、`src/router/route-tab-sync.test.tsx`、`src/layout/menu-items.test.ts`、`src/store/modules/login.test.ts`
- 工具与组件：`src/utils/order-workflow.test.ts`、`dashboard-stats.test.ts`、`notification.test.ts`、`build-route.test.ts`、`ai-stream.test.ts`、`html-sanitizer.test.ts`、`markdown.test.ts`、`random-id.test.ts`、`websocket.test.ts`、`src/components/ai-chat/transcript.test.ts`、`src/components/ai-chat/use-auto-scroll.test.tsx`、`src/hooks/useServerHistoryChart.test.tsx`

## 分级验证要求

- **纯文档修改（`AGENTS.md`、`.agents/`）**：检查 Markdown 相对链接真实存在、`git status --short` 范围准确、无敏感信息。
- **低风险文案/局部样式修改**：运行 `pnpm typecheck` 与 `pnpm lint`（并说明手工目视检查项）。
- **纯工具 / hook / store 逻辑修改**：运行对应测试文件 + `pnpm typecheck` + `pnpm lint:ci`。
- **路由 / API / 认证 / 菜单 / 构建插件修改**：运行 `pnpm lint:ci && pnpm test && pnpm build:prod`。
- **动态路由回归必测场景**：冷启动深链（不依赖 App 补调 ensure）、菜单加载中取消、多 router 共享单次菜单请求、`getRoutes` 失败后重试、登出/`token-invalid` 后重新登录；须校验实际渲染页面而不仅是 URL（防止 `RouterProvider` 未换 `key` 残留旧状态）。
- **常驻 `system`/`monitor` 模块回归**：覆盖无 `getRoutes` 时全部 6 个常驻页可见、后端重名目录/叶子合并、额外动态子路由挂载及隐藏页抑制。

## 新增测试约定

- 工具测试放源文件旁 `*.test.ts`，组件测试放 `*.test.tsx`（使用 `@testing-library/react`，外部事件/命令式导航用 `act` 包裹并在每例后清理）。
- `beforeEach` 清理 `sessionStorage`/`localStorage`；固定 ID 时用 `vi.stubGlobal` mock `crypto.randomUUID`。
- 不发起真实网络请求，聚焦纯逻辑与 mock 边界。

## 交付说明清单

最终交付至少包含：

- 改了什么。
- 为什么这么改。
- 做了哪些验证（实际命令与结果）。
- 没有验证什么或还依赖哪些外部环境（如真实后端 API、WebSocket 推送、DeepSeek 服务、Nginx 代理）。
