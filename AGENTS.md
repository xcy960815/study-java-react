# study-java-react AI 协作入口

本文件是后续 AI 进入 `study-java-react` 时的薄入口与规则索引。长期执行规则、架构边界和稳定知识放在 `.agents/`。

## 项目定位与事实

- **定位**：React 19 + TypeScript 5.9 + Vite 7 后台管理前端 SPA。
- **核心技术栈**：React 19、`react-router-dom` 7、Ant Design 6、Tailwind CSS 4、`@ant-design/icons`、`@icon-park/react`、Zustand 5、Axios、`localStorage` Token 存储、ECharts 6、STOMP/WebSocket、Vitest 5 + `@testing-library/react` + jsdom。
- **包管理与环境**：`pnpm@10.33.0`，Node 22+；环境变量目录为 `env/`（`env/.env.daily`、`env/.env.pre`、`env/.env.prod`），生产产物输出 `dist/` 由 Nginx 托管。
- **CI 现状**：`.github/workflows/quality.yml` 在 PR 及推送 `main`/`master` 时运行 `pnpm lint:ci`、`pnpm test`、`pnpm build:prod`；`pnpm check` 运行 `pnpm lint:ci && pnpm build:prod`（不含测试，需单独跑 `pnpm test`）。
- **关联姊妹仓**（位于 `/Users/opera/Documents/my-repositories/`）：
  - `study-java`：Spring Boot 3 + Maven 后端，是接口契约、DTO/VO 与权限注解的真相来源。其 `docker-compose.yml` 创建 `study-java-network` 及 MySQL/Redis/后端；本仓库 compose 仅运行 React 容器并加入该网络。
  - `study-java-vue`：同一后端的 Vue 3 + Element Plus + Pinia 原版前端。本仓复刻并对齐其核心行为，但依赖与局部实现存在差异（如 Vue 侧使用了 lodash/dayjs/uuid/MD5，本仓已精简），切勿盲目跨仓套用结论。

## 先读什么

1. 先读与任务相关的 `.agents/core/` 规则文档。
2. 涉及目录、页面域与生成物时读 [.agents/core/project-overview.md](.agents/core/project-overview.md)。
3. 涉及路由、动态菜单注册、常驻模块、认证会话、Axios 或插件时读 [.agents/core/architecture.md](.agents/core/architecture.md)。
4. 运行命令、CI 或 Docker 前读 [.agents/core/development.md](.agents/core/development.md)。
5. 编写或声称测试覆盖前读 [.agents/core/verification.md](.agents/core/verification.md)。

## 规则索引

- [.agents/core/project-overview.md](.agents/core/project-overview.md)：项目用途、姊妹仓关系、目录结构与生成物。
- [.agents/core/architecture.md](.agents/core/architecture.md)：路由与动态菜单注册模型、常驻 `system`/`monitor` 模块、认证/会话生命周期、Axios 刷新与构建插件。
- [.agents/core/development.md](.agents/core/development.md)：Node/pnpm 环境、环境变量模式、开发/检查/构建命令、CI 与 Docker。
- [.agents/core/decision-gates.md](.agents/core/decision-gates.md)：可直接做 vs 须先确认、精简优先、极简代码洁癖与规则沉淀模板。
- [.agents/core/documentation-policy.md](.agents/core/documentation-policy.md)：`.agents/` 与 `docs/` 的文档归属规则。
- [.agents/core/verification.md](.agents/core/verification.md)：按改动风险分级的最小充分验证与动态路由/常驻模块回归要求。
- [.agents/standards/git-contribution-hygiene.md](.agents/standards/git-contribution-hygiene.md)：固定提交身份、禁止 AI 尾注、Merge commit、Husky 钩子与推送回退。

## 默认工作方式

1. 定位功能域与用户可见行为，先读直接相关的路由、页面、API、Store 与工具文件。
2. 查真实调用链：view/component → store/hook → `src/apis/**` → `src/utils/request.ts`（后端契约对照 `study-java`）。
3. 核上下游边界：认证/会话变更须联合追踪 `src/utils/request.ts`、`src/utils/token.ts`、`src/utils/event-emits.ts`、`src/router/route-helpers.tsx`、`src/App.tsx`。
4. 写前先用 `rg` 查重，优先复用已有 `src/utils/`、`src/hooks/`、`src/components/ui/` 与 `src/apis/`。
5. 对照 [.agents/core/decision-gates.md](.agents/core/decision-gates.md) 判断是否需要先请用户确认。
6. 保持分层：业务页遵循后台菜单驱动（除已批准常驻的 `dashboard`、`user/info`、`password`、`system`、`monitor` 外，不擅自加进 `staticLayoutRoutes`）；API 调用统一走共享 `request` 实例。
7. 做最小必要修改，沿用 Ant Design、Tailwind 工具类、路由 `handle` 元数据（`title`/`icon`/`hidden`）与现有 API 封装风格。
8. 完成后按 [.agents/core/verification.md](.agents/core/verification.md) 运行最小充分验证（`pnpm typecheck`、`pnpm lint:ci`、`pnpm test`，必要时 `pnpm build:prod`）。
9. 未获用户明确授权，不执行提交、推送、合并或历史改写。

## 代码取舍

- **防过度防御**：几乎不会发生的边界或并发问题，先讲清概率并经用户确认后再加，严禁为“理论上更稳”私自膨胀代码。
- **入口单次校验**：外部数据（后端 API 响应、表单输入、后端菜单树、WebSocket 载荷、Storage/URL 参数等）只在边界校验与收窄一次，内部靠 TypeScript 严格类型流转，禁止层层重复判断。
- **拒绝提前抽象**：单次使用的逻辑就近内联（至少 2 个长期真实调用方或隔离明确复杂性才抽 `src/hooks/`、`src/utils/` 或 `src/components/ui/`），禁止无边界价值的换名/透传包装。
- **控制复杂度**：非必要不用 `try/catch`（禁止 `throw` + 紧邻 `catch` 当局部控制流；Axios 错误提示与 token 刷新已在 `src/utils/request.ts` 统一处理），能单函数清晰搞定的别硬拆；语义不同路径保持分开，不硬合带开关的函数。
- **严格类型与减法优先**：TS/TSX 禁写 `any`（外部/错误边界收窄后消费），满足 `eslint . --max-warnings 0` 与 `tsc -b` 零警告；改完默认追求相关代码变少，变多时必须是新的真实业务行为。

## 不要碰的内容

- 生成物与依赖目录：`node_modules/`、`dist/`、`dist-ssr/`、`coverage/`、`*.tsbuildinfo`、`public/file-structure.json`（由 `src/plugins/file-structure.ts` 生成并被 git 忽略）、`.husky/_/`。
- 锁文件：`pnpm-lock.yaml` 仅通过 `pnpm` 命令更新，禁止手改。
- 凭据与环境文件：`env/.env.*` 修改需谨慎，严禁将真实密钥、Token 或私钥写入代码、文档或提交说明。
- 路由红线：动态路由 `component` 须可解析到 `src/views/**`（`.vue` 后缀自动映射为 `.tsx`），含 `layout` 的值使用常驻 `MainLayout`，禁止嵌套第二层外壳；登出/失效重置必须切换 `RouterProvider` 的 `key`。
- 提交钩子：`.husky/pre-commit` 运行 `pnpm exec lint-staged`，`.husky/commit-msg` 校验 Conventional Commits，禁止私自删除或绕过。

## 交付要求

每次交付至少说明：

1. **改了什么**：涉及的页面、路由、组件、API、Store、工具与测试文件。
2. **为什么这么改**：根因、取舍或与后端/Vue 姊妹仓的对齐点。
3. **做了哪些验证**：实际执行的命令与结果（如 `pnpm lint:ci`、`pnpm test`、`pnpm typecheck`、`pnpm build:prod`）。
4. **没有验证什么或还依赖哪些外部环境**：例如真实后端 API、WebSocket 推送、DeepSeek 服务、Nginx 代理等。
