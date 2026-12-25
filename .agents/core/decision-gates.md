# 决策门槛

本文件是横切规则，适用于修 bug、新需求、样式调整、重构、文档维护与 review。

## 可以直接做

确认真实调用链后，以下改动通常可直接完成：

- 小范围 bug 修复，不改变业务语义、后端契约、动态路由注册机制或认证守卫逻辑。
- 局部 UI 文案/布局调整，不影响 `MainLayout`、全局样式或 `src/components/ui/` 公共 API。
- 补充单元测试、修复 ESLint/TS 错误、清理明显未使用的局部变量或导入。
- 更新 `.agents/` 中已确认规则的措辞，不扩大规则边界。

直接做也必须在交付时说明影响范围和验证结果。

## 必须先提示用户确认

若用户未明确授权，遇到以下情况先说明影响与风险并等待确认：

### 路由、菜单与会话安全

- 修改 `staticLayoutRoutes` 成员（特别是把新业务页加入常驻白名单）、`route-patches.ts` 目录合并规则或 `ensure-dynamic-routes.ts` 幂等/取消/重试机制。
- 修改 `src/App.tsx` 的 `RouterProvider` `key` 切换与会话重置逻辑。
- 修改 `src/router/route-helpers.tsx`、`src/utils/token.ts` 或 `src/store/modules/login.ts` 的登录/登出/重定向语义。
- 修改 `src/utils/request.ts` 的鉴权头、401 刷新队列、重试或全局错误提示。

### 接口、状态与公共组件

- 修改 `src/apis/**` 的后端路径、HTTP 方法或 DTO/VO 契约（对照 `study-java` 与 `study-java-vue`）。
- 修改 `src/utils/order-workflow.ts`（幂等键/结算草稿/冲突检测）或 `src/utils/websocket.ts` 协议语义。
- 修改 `src/components/ui/`、`MainLayout` 或 `src/utils/route-icons.tsx` 的公开 props/接口或全局 Ant Design / Tailwind 4 配置。

### 构建、CI、Hooks 与配置

- 修改 `vite.config.ts`、`vitest.config.ts`、`eslint.config.js`、`tsconfig*.json`、`env/.env.*`。
- 修改 `Dockerfile`、`nginx.conf`、`docker-compose.yml`、`.github/workflows/**`。
- 修改 `.husky/`、`commitlint.config.cjs`、`package.json` 依赖或 `lint-staged` 配置。

### 大范围删除、迁移与重构

- 删除大块页面模块或跨目录移动 `src/apis/`、`src/store/`、`src/router/`、`src/utils/` 公共入口。
- 抽离新的跨模块基础抽象。

## 规则沉淀

发现值得沉淀的新规则时，可按以下格式提出建议；实际写入需获用户批准，纯审计或无关任务只报告建议，不为此暂停主任务：

```text
发现一个可能值得沉淀的新规则：
- 场景：
- 风险：
- 建议规则：
- 建议放入哪个 .agents 文件：
```

## 精简优先规则

- **防过度防御**：几乎不会发生的边界或并发问题，先讲清概率并经用户确认后再加，严禁为“理论上更稳”私自膨胀代码。
- **入口单次校验**：外部数据（API 响应、菜单树、WebSocket 载荷、表单输入、Storage/URL 参数）只在边界校验与收窄一次，内部靠 TypeScript 类型系统流转，禁止层层重复判断。
- **拒绝提前抽象**：只有一个明确调用方的逻辑留在当前页面/模块附近；至少 2 个长期真实调用方或隔离明确复杂性才抽 `src/hooks/`、`src/utils/` 或 `src/components/ui/`。
- **控制复杂度**：非必要不用 `try/catch`（禁止 `throw` + 紧邻 `catch` 当局部控制流），能单函数清晰搞定的别硬拆。
- 不主动增加旧数据兼容分支、历史字段 fallback 或无根据默认值。
- 语义不同的路径保持分开，不为了形式统一硬合成带开关的函数。
- 请求/响应 DTO 与 VO 接口就近放在所属 `src/apis/*.ts` 中，不新建只导出单个类型的碎片文件。

## 极简代码洁癖规则

- 写新代码前必须先用 `rg` 搜索同目录与 `src/utils/`、`src/hooks/`、`src/components/`、`src/apis/` 查重，严禁重复造轮子。
- 默认追求改动后相关代码总量减少；若变多，交付时必须说明新增代码承担的真实职责。
- 发现死代码、无效默认值、只做参数改名/透传的单次调用私有包装或未使用导入时，优先删除。
- 检查职责归属：`src/apis/**` 做薄请求封装，`src/store/**` 管跨页共享状态，`src/hooks/**` 放可复用 React hooks，`src/utils/**` 放纯工具与基础设施，`src/views/**` 做页面编排。直接涉及且迁移范围可控的错层代码应迁回正确位置并同步更新引用与测试，不留空壳转发文件。
- 公开组件 props、hook 返回契约、路由工具与复杂业务规则应写表达真实业务语义的 JSDoc，不写重复函数名的注释；签名或行为变化时同步更新。
