# AGENTS.md

本仓库的规范和目录结构，写代码和文档前先读。使用说明见 [README.md](README.md)，设计见 [docs/对接方案.md](docs/对接方案.md)，部署见 [DEPLOY.md](DEPLOY.md)。

## 编码规范

- 语言：文档用中文；代码一律用英文，包括标识符、参数、命令、日志、错误信息、接口返回的文字和示例数据；界面文字按[国际化](#国际化)放进语言包，代码里的中文只出现在中文语言包里。
- 命名：用行业通用的英文单词，优先一个单词，语义清晰；一个单词说不清时再组合；不用缩写和生造词。
- 注释：不写，靠命名和结构表达意图，导出的符号也不写文档注释；只保留编译指令和生成代码自带的标记。
- 简单：职责清晰，高内聚低耦合；不重复，不过度抽象；参数通用、可扩展；先做最小的完整方案。
- 复用：优先用成熟的开源库，不自研同类功能；页面、组件和交互照 Tandem 网页的写法，平台的登录、账号菜单和 Login As 照模板逐个文件移植（对照见 README）。
- 接口：遵循 HTTP 的通行做法。浏览器只调用本应用：`/tandem/api/*` 代理到 Tandem 的 `/api/*`，另有 `/api/_version`；服务端返回的错误和 Tandem 同一个格式 `{"error": {"code": "…", "message": "…"}}`，错误码沿用 Tandem 的。
- 不留冗余：不加用不到的代码、配置、环境变量、字段和文档；不留空目录和占位文件；不为兼容旧代码或旧数据保留分支。
- 统一：同一个概念在代码、文案、接口和文档里用同一个词，和 Tandem、平台模板用的词一致。
- 密钥：Tandem 的 key、平台令牌和密码不进仓库、日志和文档；本机的值只写进 `.env`。

## 文档规范

- 分工：AGENTS.md 写规范和目录结构；README.md 写使用说明：依赖、配置、运行、和模板的对照；DEPLOY.md 写部署步骤；`docs/对接方案.md` 写设计：两个应用的分工、架构、用到的 Tandem 接口、平台要提供的和需要拍板的决定。各份不重复，需要时互相指过去。
- 文件名：`docs/` 下的文档用中文，和一级标题一致，如 `docs/对接方案.md`；根目录的 README.md、AGENTS.md、DEPLOY.md 除外。
- 图只放 SVG，统一放在 `docs/images/`，文件名和引用处的图题一致；用 `<img src="…" alt="图题">` 引用，不用 `![图题](…)`，Markdown 图片语法会把路径里的中文编码成 `%E6…`。
- 改变设计时先改 `docs/对接方案.md`，再改代码。文档只写最终的设计：不写实施计划和阶段，不保留被替换的内容和放弃的方案；还没定的放进“需要拍板的决定”，定下后改写成结论。
- 官方文档没写清楚、要实测的地方标【需实测】，实测后改写成结论。
- 涉及外部规范和第三方项目的结论注明版本或日期，如 RFC 8628（2019-08）、@mspbots/react 428.0.12、tandem-plugin 0.3.0、2026-12-04 查阅。

## 目录结构

```
tandem/
├── app/
│   ├── pages/              页面，和 Tandem 网页的路由一一对应：me（工作台）、org（管理层）、admin（管理后台，对话分列表和完整页面）、
│   │                       authorize 和 device（插件绑定的两种形式）；
│   │                       只给某个页面用的组件放在同级的 -components/（nuxt.config.ts 的 pages.pattern 排除，不生成路由）
│   ├── layouts/            default.vue：外壳的布局；映射出的 Tandem 角色变了时清空查询缓存、按新的视角重新判断当前页面
│   ├── middleware/         view.global.ts：成员视角打开组织视角的页面时回到 /me
│   ├── components/         共用组件：页面骨架、指标、图表、表格、筛选、确认框，以及报表、key、范围选择等；
│   │                       对话的抽屉 Transcript（对话列表和最近会话共用）、每一轮 Exchange 和思考过程 Thinking；
│   │                       shell/ 是区域栏、侧栏、顶栏、命令面板和菜单定义；account/ 是移植模板的账号菜单和切换租户；
│   │                       ui/ 是 shadcn-vue 的组件
│   ├── composables/        组合式函数：权限、集合、格式、名称、注册表、权限和角色等的显示名（useGlossary）、插件状态、search 参数、
│   │                       对话的读取、搜索和标题（useTranscript，抽屉和完整页面共用），以及移植模板的
│   │                       令牌变化、用户、租户、退出登录、Login As、外观，和按角色决定视角的 useView
│   ├── common/             与框架无关的工具：权限判断、日期、单元路径、版本、文件下载
│   ├── models/             search/ 是手写的 search 参数模型；api/ 由 Orval 生成
│   ├── queries/            client、errors 是手写的 QueryClient 配置和错误工具；api/ 由 Orval 生成
│   ├── utils/              移植模板的 logto、session、storage、identity、support、impersonate；tandem.ts 是生成的
│   │                       请求统一经过的 fetch，另有导出 CSV 用的 file；view.ts 是视角规则；conversations.ts 是读取对话和
│   │                       思考过程的查询选项（每次读取都记审计，取到后不再重新请求）；其余是集合、选项等辅助函数
│   ├── plugins/            auth.client.ts 是模板的登录守卫；query.ts 是 TanStack Vue Query
│   ├── assets/css/         Tailwind 入口和主题（Tandem 的 theme.css，另加深色）
│   ├── app.vue、error.vue  根组件和错误页
│   └── meta.d.ts           页面 meta 的类型：title
├── i18n/                   语言包（zh-CN 是类型来源）、数字和日期格式、vue-i18n 配置
├── server/
│   ├── routes/tandem/      /tandem/** 代理到 Tandem 的 /api/**
│   ├── api/_version.get.ts 部署版本
│   ├── database/           schema.ts 是表定义；migrations/ 由 drizzle-kit 生成，提交
│   ├── plugins/            migrations.ts：启动时执行迁移
│   └── utils/              identity.ts 校验平台令牌；tandem.ts 注册组织和成员、按角色签发和轮换 API key；
│                           drizzle.ts 导出 useDrizzle()、表和 migrated()（加 advisory lock 迁移，签发 key 前再确认一次）；
│                           secret.ts 加密 key
├── shared/                 前端、服务端和 nuxt.config.ts 共用：roles.ts 是平台角色到 Tandem 角色的转换；dev-user.ts 是本机开发身份
├── contracts/tandem.json   Tandem 的接口契约（apps/api/docs/openapi.json 的副本）
├── docs/对接方案.md         设计
├── AGENTS.md、README.md、DEPLOY.md
├── Dockerfile              构建镜像，默认监听 39400
├── compose.yaml            本机的 Postgres 17（Compose 项目名 mspbots-tandem）
├── .env.example            本机 .env 的样例
├── drizzle.config.ts
├── components.json         shadcn-vue 命令行的配置
├── orval.config.ts
└── nuxt.config.ts
```

- 按需创建：没有内容就不建目录。
- 前端和服务端共用的代码放 `shared/`，从 `#shared/…` 导入；别的代码不跨 `app/` 和 `server/` 引用。

## Nuxt 约定

- 单页应用：关闭 SSR（`ssr: false`），服务端只做代理、认人、签发 key 和迁移。
- 显式导入：关闭了 Nuxt 对 `components/`、`composables/`、`utils/` 的自动导入（`components.dirs: []`、`imports.scan: false`），本应用的组件、组合式函数和工具一律显式导入；Nuxt 的组合式函数（`useRoute`、`navigateTo`、`useRuntimeConfig` 等）从 `#imports` 导入，`definePageMeta`、`defineNuxtPlugin` 这类宏直接用。别名：`~/` 是 `app/`，`~~/` 是仓库根目录（如 `~~/i18n`）。
- 集中导出：`app/` 下每一级目录都有 `index.ts`，导出这一级的文件和子目录；目录外从目录导入，如 `~/components`、`~/composables`，不深入到目录里的文件。`app/components/ui` 按 shadcn-vue 的约定一个组件一个目录，从 `~/components/ui/<组件>` 导入。较重的对话框和抽屉用 `defineAsyncComponent` 导出。
- 页面：`app/pages/` 下的文件就是路由；只给某个页面用的组件放同级的 `-components/`，照常用 `index.ts` 集中导出；跨页面的放 `app/components/`。页面用 `definePageMeta({ title })` 声明标题，面包屑和浏览器标题从这里取，详情页用 `useCrumb` 补上最后一级；菜单定义在 `components/shell/menu.ts`，视角规则在 `utils/view.ts`，路由守卫和菜单用同一条规则。
- search 参数：用 `app/models/search` 里手写的 zod 模型，字段写成 `.default(x).catch(x)`，能从契约的参数模型推出来时从它推；页面用 `useSearch(<模型>)` 读取和修改，默认值不写进地址栏。插件打开的 `/authorize` 例外：直接读原始的查询串，参数原样转给 Tandem。
- 生成：`app/models/api`（zod 模型和同名类型）、`app/queries/api`（按 tag 分文件的请求函数和 TanStack Vue Query 的查询、变更、查询键）由 Orval 从 `contracts/tandem.json` 生成，配置在 `orval.config.ts`。请求都经过 `app/utils/tandem.ts`：失败时抛出带 `status` 和 `info`（错误响应体）的 Error，成功时直接返回数据。契约变了就把 Tandem 的 `apps/api/docs/openapi.json` 复制到 `contracts/tandem.json`，再运行 `pnpm generate`；生成的目录提交、不手改，也不放手写的文件。
- 服务端：代理只有 `server/routes/tandem/[...path].ts` 一处，个人凭证类操作在代查时也只在这里拒绝；工具放 `server/utils/`，h3 的函数从 `h3` 导入。表只手写一份 `server/database/schema.ts`，代码里用驼峰、库里用下划线（`casing: 'snake_case'`），改了运行 `pnpm migration` 生成迁移；迁移只向前，提交，启动时和签发 key 前加锁执行。

## 国际化

界面文字用 vue-i18n 的组合式 API（经 @nuxtjs/i18n），有英文和简体中文，默认英文：

- 语言包在 `i18n/locales/`：`zh-CN.ts` 是类型来源（导出 `Messages`），`en-US.ts` 标注为同一类型，两边的键对不上时 `pnpm typecheck` 会报错。数字和日期的格式在 `i18n/formats.ts`。
- 默认语言是 `en-US`（`nuxt.config.ts` 的 `i18n.defaultLocale`），缺键时也回退到 `en-US`（`i18n/i18n.config.ts` 的 `fallbackLocale`）；不按浏览器语言或 cookie 选语言（`detectBrowserLanguage: false`），所以每个人看到的都是英文。
- 中文语言包保留，但界面上暂时没有语言菜单。切换语言的 `useLanguage` 还在，切换后不保存，刷新后回到英文。
- 语言包按需加载：只加载当前语言，切换时再加载另一种。语言的名称写在 `nuxt.config.ts` 的 `i18n.locales`，用这种语言自己的名称（“简体中文”、“English”），不翻译。
- 界面文字都用 `t()` 取，不写死在模板和代码里；加文案时两个语言包同时加同一个键。从模板移植的英文提示也放进语言包。
- 键按作用域分：`ui` 放多个页面共用的词，`shell` 放外壳，每种枚举一个作用域（如 `status`、`role`），其余每个页面一个作用域。
- 数据里只放枚举值和中性的时间，显示时再翻译和格式化；计数用 vue-i18n 的复数写法；要把组件嵌进句子时用 `I18nT`，带 `scope="global"`（本应用只有全局作用域）。
- 客户自己的数据和标识（名称、对话、文档、日志等）和技术标识（模型名、文件路径、cron 表达式、时区名）不翻译。

## TypeScript 和 Vue

- Vue 单文件组件用 `<script setup lang="ts">`；样式只写 Tailwind CSS 的类，不写 `<style>`，主题变量在 `app/assets/css/theme.css`。
- 组件用 shadcn-vue（reka-ui），shadcn-vue 有的不自己写；查询、表格、虚拟滚动和表单用 TanStack，图标用 Lucide；图表用 Unovis，Unovis 没有的图形用 d3 的子模块扩展，不引用整个 `d3` 包。
- 表格的排序、筛选和搜索都在服务端：筛选值是分面选中的值，表格默认的 filterFn 用注册过的 `arrHas`，不让 TanStack Table 在客户端自动选 filterFn。
- 按需加载：页面按路由分包；图表、较重的对话框和抽屉用异步组件，首屏以下的内容进入可视区域再渲染（`Panel` 的 `lazy`，以最近的带 `data-scroll-restoration-id` 的滚动区域为准：主内容区或抽屉）。
- 依赖写在 `package.json` 里，写具体版本，不写范围。
- TypeScript 6.0.3、vue-tsc 3.3.14；类型检查运行 `pnpm typecheck`，前端和服务端一起检查。
