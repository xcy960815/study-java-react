# 架构说明

## 入口流程

```text
src/main.tsx
  -> createAppRouter()（在 React 渲染之外创建）
  -> src/App.tsx(initialRouter)
  -> keyed RouterProvider
  -> src/router/index.tsx
  -> RouteEventBridge
  -> GuestOnlyRoute 或 RequireAuth
  -> MainLayout
  -> src/views/ 页面（静态外壳或动态 patch 的子路由）
```

`src/main.tsx` 以 `StrictMode` 挂载 React，导入 `src/index.css`（Tailwind CSS 与根视口尺寸）。

## 路由与菜单模型

静态外壳定义在 `src/router/index.tsx`。除明确批准常驻的 `system`/`monitor` 模块外，其余业务页面由后端菜单驱动：

- **访客专用路由**：`/login`、`/register`。
- **认证后主壳**：`/`（`id: layout`），常驻 `MainLayout`。
- **静态子路由（`staticLayoutRoutes`）**：`dashboard`、隐藏页 `user/info` / `password`、兼容重定向 `/lab/virtual-threads`，以及用户明确批准常驻的 `system`（menu/user/role/data-dictionary）和 `monitor`（server/report）。它们共享 `MainLayout`，数据读写权限仍由后端 API 强制校验。
- **重名目录合并**：常驻 `system` 与 `monitor` 拥有稳定 ID；`route-patches.ts` 跳过重复常驻页，将后端新增子路由 patch 进既有父节点 ID，禁止因为根路径常驻就丢弃整个后端分支。
- **幂等动态注册**：`ensureDynamicRoutes({ router, patch?, signal? })`（`src/router/ensure-dynamic-routes.ts`）按 router 实例使用 `WeakSet` 保证幂等。多个调用仅共享当前会话的菜单请求 Promise，绝不共享某次导航的 `patch` 回调或其他 router 的注册结果。`hasAddedRoutes` 仅作 UI 镜像，不作注册门禁。取消的导航不得执行 patch 或标记注册完成。会话重置会使在途菜单响应与缓存失效。
- **触发入口**：`src/App.tsx`（已有 token 时与 `login` 事件时）与 `patchRoutesOnNavigation`。`MainLayout` 不负责注册路由；`createAppRouter` 无单例绑定副作用。
- **深链与刷新**：每次认证态 `patchRoutesOnNavigation` 均等待自身 router 的注册完成再 rematch；`matches` 可能仅为部分父级匹配，不能假设最后一个 match 是 `catchall`。菜单请求失败须抛出到可重试错误视图，绝不渲染假 404，也不缓存失败结果。
- **后台注册失败**：在 dashboard 等静态页失败时，`App` 展示绑定到该 router 实例的重试告警；旧实例的过期失败不能污染当前会话。
- **登出 / `token-invalid`**：`App` 销毁旧 router、重置路由与用户状态、创建新 router 并跳转 `/login`。**必须变更 `RouterProvider` 的 `key`**（仅换 `router` prop 会残留旧内部状态）。旧会话延迟返回的用户信息不得恢复旧用户。
- **路由 `handle` 元数据**：`title`（菜单与标题后缀）、`icon`（菜单图标与 favicon key，映射在 `src/utils/route-icons.tsx`）、`hidden`（是否在侧栏隐藏）。

`src/layout/index.tsx` 使用 `src/layout/menu-items.ts` 按完整路径递归合并常驻模块与后端树；重复后端目录不得覆盖常驻子项，空目录与缺组件的叶子会被过滤，隐藏静态页即使被后端回显也保持隐藏。`RouteTabMetaSync` 通过 `src/utils/system-style.tsx` 同步标签页标题与图标。

## 认证与会话流

- Token 存储（`src/utils/token.ts`）：`study_java_react_token`、`study_java_react_refresh_token`、`clearAuthTokens()`。
- 守卫（`src/router/route-helpers.tsx`）：
  - `RequireAuth`：未登录跳转 `/login` 并通过 `state.from` 保留 pathname/query/hash（catch-all 也套此守卫以便登录后回到深链）。
  - `GuestOnlyRoute`：已登录跳转 `/dashboard`。
  - `HomeRedirect`：按 token 分流 `/` 至 `/dashboard` 或 `/login`。
- 登录动作（`src/store/modules/login.ts`）：`login()` 存储双 token 后触发 `login` 事件；`logout()` 调用后端登出，无论请求成败均清理本地 token 并触发 `logout`。
- 跨模块事件（`src/utils/event-emits.ts`）统一承载会话事件。

## HTTP 与 API 模块

共享 Axios 实例位于 `src/utils/request.ts`：

- `baseURL` 为 `import.meta.env.VITE_API_DOMAIN_PREFIX`。
- 除 `/login`、`/register`、`/captcha`、`/refreshToken` 外自动附加 `Authorization: Bearer <token>`。
- 响应拦截器直接返回 `response.data`。
- `401` 匹配 `loginEnum.InvalidToken` 时触发刷新令牌流程，并发请求排队重放；刷新失败清理状态并触发 `token-invalid`。
- 其他错误统一通过 `message.error` 提示并 `Promise.reject(error)`。

API 包装按业务域位于 `src/apis/`（`login.ts`、`goods.ts`、`order.ts`、`deepseek.ts`、`lab.ts`、`upload.ts`、`report.ts`、`system/*`、`monitor/*`），DTO/VO 类型与接口函数就近放置。

## 关键共享工具

- `src/utils/websocket.ts`：STOMP/SockJS 客户端（服务器监控推送 + 订单支付通知）。
- `src/utils/order-workflow.ts`：支付幂等键、结算草稿中转、下单校验与订单状态冲突检测。
- `src/utils/build-route.tsx`：后端菜单树转 React Router 子路由（`.vue` 后缀映射 `.tsx`，含 `layout` 使用常驻 `MainLayout`）。
- `src/components/ui/`：共享展示组件。

## Vite 配置与插件

`vite.config.ts` 配置 `@ -> src` 别名、React/Tailwind CSS 4 插件、vendor 分包、基于环境变量的代理、`assets/{js,css,img,other}` 输出目录及 `fileStructurePlugin()`（开发/构建时写入 `public/file-structure.json`，开发态提供 `/api/project/file-structure`）。

## 扩展点

- **新业务页**：创建 `src/views/<domain>/index.tsx`，在 `src/apis/` 补充接口，并在后端添加对应菜单；除非必须在无 `getRoutes` 时可用，否则不加入 `staticLayoutRoutes`。
- **新菜单图标**：在路由 `handle.icon` 与 `src/utils/route-icons.tsx` / `src/layout/index.tsx` 补充映射。
- **新环境变量**：在 `env/` 新增模式文件并补齐 `package.json` 脚本。
