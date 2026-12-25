# 项目概览

## 项目用途

`study-java-react` 是面向 Java 学习/后台管理系统的 React 19 管理前端，覆盖登录/注册、仪表盘工作台、用户中心、通知中心、系统管理（用户/角色/菜单/数据字典）、监控（服务器指标/日报）、商品与分类、订单工作流、文件上传、虚拟线程实验与 DeepSeek 对话/模型页面。

本仓库为纯前端 SPA，通过 Vite（开发）或 Nginx（生产）代理访问后端 API。

## 姊妹仓库关系

三端位于 `/Users/opera/Documents/my-repositories/`：

- `study-java`：Spring Boot 3 + Maven 后端，提供 `docker-compose.yml` 与 `study-java-network`，是 API 契约、权限注解与 DTO/VO 的真相来源。
- `study-java-vue`：Vue 3 + Element Plus + Pinia 原版前端。
- `study-java-react`（本仓）：React 19 + Ant Design 6 + Zustand + Vite 7 姊妹前端。

注意：不要盲目跨仓套用依赖或实现结论（例如 Vue 使用了 lodash/dayjs/uuid/MD5，本仓已移除未使用的依赖），也不要忽略两者在 axios 超时、URL 构建、错误提示上的潜在漂移。

## 主要技术栈

- React 19、`react-router-dom` 7
- TypeScript 5.9（严格模式）
- Vite 7 + `@tailwindcss/vite`（Tailwind CSS 4）
- Ant Design 6、`@ant-design/icons`、`@icon-park/react`
- Zustand 5
- Axios
- ECharts 6、`@stomp/stompjs`
- Vitest 5 + `@testing-library/react` + jsdom
- `pnpm@10.33.0`

## 源码目录结构

```text
src/
  apis/          按业务域分组的强类型 API 包装（含 monitor/、system/）
  assets/        静态资源
  components/    可复用 UI 组件（含 ai-chat/、ui/）
  enums/         共享枚举
  hooks/         自定义 React hooks
  layout/        认证后主外壳与侧栏菜单合并逻辑
  plugins/       Vite 插件（含 file-structure.ts）
  router/        浏览器路由、handle 元数据、动态注册与认证守卫
  store/         Zustand store（login、notification、system、theme）
  utils/         request、token、event-emits、build-route、order-workflow、websocket 等
  views/         页面级模块
```

## 当前页面域（以 `src/views/` 为准）

- 认证与账户：`login`、`register`、`password`、`user/info`
- 工作台与错误页：`dashboard`、`error`
- 系统管理：`system/user`、`system/role`、`system/menu`、`system/data-dictionary`
- 监控与报表：`monitor/server`、`monitor/report`
- 业务与实验：`goods`、`goods/category`、`order`、`file-upload`、`lab/virtual-threads`
- AI 集成：`deepseek/chat`、`deepseek/models`

## 关键根文件

- `package.json`：脚本、依赖、`lint-staged`、`packageManager`。
- `vite.config.ts`：环境变量目录（`env/`）、代理、分包、别名与插件。
- `vitest.config.ts`：独立配置（不合并 `vite.config.ts` 以避开构建插件），声明 `@ -> ./src` 与 `jsdom`。
- `eslint.config.js`：ESLint Flat Config（TS/TSX、React hooks、React refresh）。
- `tsconfig*.json`：TS 项目引用与严格编译选项。
- `Dockerfile`、`nginx.conf`、`docker-compose.yml`：容器构建与 SPA 托管。
- `.github/workflows/quality.yml`、`docker-build.yml`：CI 质量检查与 tag 镜像发布。

## 运行形态与生成物

- 本地开发：`pnpm dev`（`env/.env.daily`），代理 `VITE_API_DOMAIN_PREFIX` 至 `VITE_API_SERVER_DOMAIN` 并重写为 `VITE_API_SERVER_DOMAIN_PREFIX`。
- 生产构建：`pnpm build:prod` 先跑 `tsc -b` 再跑 `vite build --mode prod`，输出至 `dist/`，Docker 内用 Node 22 构建并由 Nginx 托管（含 `try_files ... /index.html` 与 `/prod-api/` 代理）。

禁止手动编辑：

- `node_modules/`、`dist/`、`dist-ssr/`、`coverage/`、`node_modules/.tmp/*.tsbuildinfo`
- `public/file-structure.json`（由 `src/plugins/file-structure.ts` 生成）
- `.husky/_/`
- `pnpm-lock.yaml`（通过 `pnpm` 维护）
