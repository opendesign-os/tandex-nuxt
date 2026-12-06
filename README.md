# Tandem（平台入口）

MSPbots 平台上的 Tandem 入口：和平台其他应用一样部署在平台域名的 `/apps/tandem/` 下、嵌进平台外壳，沿用平台的 Logto 登录，按令牌里的租户和角色展示 Tandem 的工作台、管理层和管理后台；也是插件绑定的登录地址（`/authorize`、`/device`）。页面、外壳和交互照 Tandem 网页做，数据全部来自 Tandem；本应用自己的数据库只存签发的 key。管理的来源是平台的角色和租户、成员体系：浏览器只和本应用的服务端通信，服务端校验平台令牌，再用 Tandem 的系统级 API key 把租户、成员和角色转换成 Tandem 的组织、成员和授权，为成员（或组织加角色）签发 30 天的 API key，加密存库，带着它代理 Tandem 的网站接口；Tandem 仍按自己的授权校验每个请求。设计见 [docs/对接方案.md](docs/对接方案.md)，规范和目录结构见 [AGENTS.md](AGENTS.md)，部署见 [DEPLOY.md](DEPLOY.md)。

## 依赖

| 依赖 | 用途 |
|---|---|
| 平台 | 共用的 Logto SPA 应用和回调页 `/auth/callback`、`/auth/config`；setting 的 Login As 接口；外壳 |
| Tandem | 唯一的数据来源：网站接口 `/api/*`，以及注册和令牌接口（见对接方案） |

技术栈和版本跟现有 Tandem 网页一致（2026-12-04 查阅的最新版）：

| 用途 | 包和版本 |
|---|---|
| 框架 | Nuxt 4.7.1（Nitro 2.14、Vite 8.4、Vue 3.5.46），关闭 SSR，作为单页应用加 Nitro 服务端 |
| 登录和账号菜单 | 逐个文件移植平台模板（@mspbots/react 428.0.12、@mspbots/layout release 分支 428.0.11）的登录、账号菜单和 Login As，对照见下；服务端用 jose 6.2.19 校验平台令牌；校验的规则和本机开发身份照 @mspbots/auth 428.0.12 移植，不依赖平台的私有包 |
| 国际化 | @nuxtjs/i18n 10.8.0、vue-i18n 11.4.25 |
| 组件和样式 | shadcn-vue（reka-ui 2.12.0）、Tailwind CSS 4.3.5、tw-animate-css 1.4.0、tailwind-scrollbar 4.0.2、@lucide/vue 1.84.0、cn 0.5.2、class-variance-authority 0.7.1、vue-sonner 2.0.9 |
| 表格和表单 | @tanstack/vue-table 9.3.1、@tanstack/vue-virtual 3.13.54、@tanstack/vue-form 1.33.6 |
| 图表 | @unovis/vue 1.8.1、d3-scale 4.0.3、d3-array 3.2.5 |
| 数据 | @tanstack/vue-query 5.108.4、zod 4.6.7、Orval 8.51.0 |
| 服务端 | lru-cache 11.5.4（内存缓存）；drizzle-orm 0.45.4、postgres 3.4.10、drizzle-kit 0.31.11（Postgres 和迁移） |
| 类型检查 | TypeScript 6.0.3、vue-tsc 3.3.14 |

## 配置

| 变量 | 何时 | 说明 |
|---|---|---|
| `ENV` | 本机 | 写成 `dev`（小写）时使用平台的本机开发身份，前后端都认；部署环境绝不能设 |
| `LOGTO_ISSUER` | 部署时设，引用 Dokploy 项目共享变量 | Logto 的 issuer，如 `https://<平台域名>/oidc`；服务端按它校验平台令牌的 `iss` |
| `LOGTO_JWKS_URI` | 部署时设，引用 Dokploy 项目共享变量 | Logto 的公钥地址；不设时取 `<LOGTO_ISSUER>/jwks` |
| `LOGTO_AUDIENCE`、`LOGTO_API_RESOURCE` | 一般不设 | 平台令牌的 `aud`：依次取 `LOGTO_AUDIENCE`、`LOGTO_API_RESOURCE`，都没有时是 `https://<LOGTO_ISSUER 的 host>/api`，和 @mspbots/auth 的规则一致 |
| `TANDEM_URL` | 部署密钥；本机联调时设 | Tandem 的地址，生产是 `https://tandem.mspbots.ai`；本机见[运行](#运行) |
| `TANDEM_KEY` | 部署密钥；本机联调时设 | Tandem 的系统级 key，只在服务端；也用来派生加密 key 的密钥 |
| `DATABASE_URL` | 部署时由平台提供；本机必设 | 本应用的 Postgres，存签发的 key；本机是 `postgres://postgres@127.0.0.1:54329/tandem` |
| `BASE_URL` | 构建时 | 挂载路径，平台上是 `/apps/tandem/`；本机不设，为 `/` |
| `PORT` | 运行时 | 监听端口，镜像里是 39400 |

平台角色到 Tandem 角色的映射在 `nuxt.config.ts` 的 `runtimeConfig.public.roles`，默认 `{"admin": ["admin", "reviewer"]}`，部署时可以用 `NUXT_PUBLIC_ROLES`（JSON）覆盖。服务端注册成员时把令牌里的平台角色按它转换成 Tandem 角色（并集去重，没有映射时传空数组），前端按转换结果是否为空决定组织视角或成员视角，两边经 `shared/roles.ts` 读同一份。所以默认只有平台组织角色 `admin` 的成员能看所有人的数据，`user`、只有全局角色或没有角色的成员只看自己的。成员的 key 和签发时注册的角色绑在一起：平台里改了角色，平台令牌续期后的第一次请求就重新注册成员、换一把 key 并吊销旧的，页面随之换菜单、重新取数据，见[对接方案](docs/对接方案.md#缓存和同步时机)。

## 运行

需要 Node.js 22.21 或更高版本、pnpm 12 和 Docker；依赖都来自公开的 npm 源。

```bash
Copy-Item .env.example .env   # PowerShell；bash 用 cp .env.example .env，再按下面补全
docker compose up -d          # 本机的 Postgres 17：Compose 项目名 mspbots-tandem，只绑定 127.0.0.1:54329，trust 认证，随 Docker 自动重启
pnpm install                  # 安装后自动运行 nuxt prepare
pnpm dev                      # http://localhost:39400，启动时自动迁移
pnpm typecheck
pnpm build
pnpm generate                 # 从 contracts/tandem.json 生成 app/models/api、app/queries/api
pnpm migration                # 改了 server/database/schema.ts 后生成迁移
```

`.env` 要有下面四行（模板的 `mspack init` 复制成 `.env.local`，Nuxt 读的是 `.env`），也可以设在启动的环境变量里：

```env
ENV=dev
DATABASE_URL=postgres://postgres@127.0.0.1:54329/tandem
TANDEM_URL=http://localhost:39300
TANDEM_KEY=<本机 Tandem 的系统级 key>
```

- 复制 `.env.example` 后按上面补全：`TANDEM_KEY` 填真实的 key，没有 `ENV=dev` 时加上。
- `TANDEM_URL` 是本机 Tandem 的地址，按 Tandem 仓库 `DEPLOY.md` 的“本机一键启动”起的 Tandem 在 `http://localhost:39300`。
- `TANDEM_KEY` 是本机 Tandem 的系统级 key，建法见 Tandem 仓库 `DEPLOY.md` 的“系统级 key”；只写进 `.env`，不提交。
- 本机不跑真实的 Logto 登录：平台的回调页和令牌都在平台域名下。`ENV=dev` 时，没有有效令牌就装上平台固定的开发令牌（Developer，租户 MSPbots.ai，角色 superAdmin、dev、admin、user，看到组织视角和切换租户），服务端按原样认它。启动时终端会说明开发身份开着还是关着；`ENV` 写成 `DEV`、`Dev` 这类近似值时提示开关必须是小写的 `dev`。
- 没有开发身份时和模板一样保持未登录：不跳 Logto，菜单是成员视角，账号菜单显示“用户”，请求得到 401，页面显示“还没有登录或登录已过期”。
- 没有设 `TANDEM_URL` 时，`/tandem/**` 返回 503 `unavailable`，菜单照常显示，页面显示出错的状态。设好 `TANDEM_URL`、`TANDEM_KEY` 后，开发身份 `develop@mspbots.ai` 会注册进本机的 Tandem。
- 数据库停过或换成了空库，dev 服务不用重启：下一次签发 key 前会自动迁移。
- 插件连本机：安装插件时配 `TANDEM_URL=<本机 Tandem 的地址>`、`TANDEM_LOGIN_URL=http://localhost:39400`，会话开始时没有有效令牌，插件就自动打开本应用的 `/authorize`；`/tandem-login` 打开 `/authorize` 或 `/device`；没配 `TANDEM_LOGIN_URL` 时运行“我的插件”里给出的 `/tandem-login http://localhost:39400`。

## 和模板的对照

登录、账号菜单和 Login As 逐个文件移植模板，函数名、`localStorage` 键、接口、请求体和提示文字和模板一致；模板里写死的英文提示放进了语言包。

| 本应用 | 模板 |
|---|---|
| `app/utils/logto.ts` | @mspbots/react 428.0.12 `src/app/logto.ts`：`beginLogin`、`pruneStaleLoginState`、`hasRefreshToken`、`refreshSession` |
| `app/utils/session.ts` | @mspbots/react 428.0.12 `src/app/session.ts`（Logto 模式）：`installDevSession`、`readToken`（含 `auth_handoff`）、`hasCredentials`、`clear`、`inSupportSession`、`restoreExpiredSupportSession`、`ensureFreshToken`、`verify` |
| `app/utils/tandem.ts` | @mspbots/react 428.0.12 `src/app/fetch.ts` 的 `$fetch`：请求前续期、401 续期重试、`auth-expired`、未安装时跳安装页 |
| `app/plugins/auth.client.ts` | @mspbots/react 428.0.12 `src/app/auth.tsx` 的 `AccessProvider`（Logto 模式） |
| `app/utils/identity.ts` | @mspbots/layout 428.0.11 `src/lib/identity.ts`；`lib/jwt.ts` 只是 `decode` 的别名，并进这里 |
| `app/utils/storage.ts` | @mspbots/layout 428.0.11 `src/lib/storage.ts` |
| `app/utils/support.ts` | @mspbots/layout 428.0.11 `src/lib/support.ts` |
| `app/utils/impersonate.ts` | @mspbots/layout 428.0.11 `src/lib/impersonate.ts` 的 `formatOnboardDate` |
| `app/composables/token.ts`、`user.ts`、`tenant.ts`、`logout.ts`、`support.ts` | @mspbots/layout 428.0.11 `src/hooks/useTokenChanged.ts`、`useUser.ts`、`useTenant.ts`、`useLogout.ts`、`useSupportAccess.ts` |
| `app/composables/theme.ts` | @mspbots/react 428.0.12 `src/app/mount.tsx` 的主题（共用的 `theme` 键，嵌入时跟随外壳） |
| `app/components/account/AccountMenu.vue`、`UserAvatar.vue` | @mspbots/layout 428.0.11 `src/components/AccountMenu.tsx` |
| `app/components/account/SwitchTenantDialog.vue`、`TenantDropdown.vue`、`RolePicker.vue`、`RoleFilterDropdown.vue`、`ComboTrigger.vue` | @mspbots/layout 428.0.11 `src/components/SwitchTenantDialog.tsx` |
| `app/components/account/SelectionTable.vue` | @mspbots/layout 428.0.11 `src/components/SelectionTable.tsx`（分页用 shadcn-vue 的 Pagination） |
| `app/components/account/SupportNotice.vue` | @mspbots/layout 428.0.11 `src/components/SupportNotice.tsx` |
| `app/components/account/ThemeSegmented.vue` | @mspbots/layout 428.0.11 `src/components/ThemeToggle.tsx` 的 `ThemeSegmented` |
| `shared/dev-user.ts` | @mspbots/auth 428.0.12 `src/dev-user.ts`：`DEV_TOKEN`、`DEV_TOKEN_PAYLOAD`、`devIdentityEnabled`、`devIdentityNearMiss`、`devIdentityHint`，名字和取值一致 |
| `server/utils/identity.ts` | @mspbots/auth 428.0.12 `src/auth.ts` 的 Logto 校验：`LOGTO_JWKS_URI`、`LOGTO_ISSUER`、`LOGTO_AUDIENCE`、`LOGTO_API_RESOURCE` 的取法，claim 的读法同 `toUser`，邮箱另转小写 |

和模板不同的地方：

- 账号菜单的位置保留在右上角头像，不在侧栏底部；嵌在平台外壳里时和模板一样不显示，交给外壳。
- 只移植 Logto 模式：没有模板的旧平台登录（`auth.target` 跳转、EdDSA 验签）和 `VITE_APP_TOKEN` 开发覆盖；登录状态在插件里判断，模板在 `AccessProvider` 里判断。
- 登录跳转只用平台的默认值：应用 ID、issuer 和 API 资源都从同源的 `/auth/config` 取，回调是同源的 `/auth/callback`；模板允许在注入的 `__MB_CONFIG__.auth.logto` 里改这些，本应用用不到，所以不需要 `LOGTO_APP_ID`。
- @mspbots/auth 只移植两样，不依赖这个包：本机开发身份，和 Logto 令牌的校验规则；不移植模板的旧平台 EdDSA 验签、`AUTH_PROVIDER` 开关、API key 网关和 `LOGTO_REQUIRE_ACTOR_TYPE`。服务端在 `ENV=dev` 而且前端配置了开发令牌时才认开发令牌，比模板多一道条件。
- 只读当前的 `supportOriginToken`，不读旧版外壳留下的 `loginAsOriginToken`；退出时照模板把它和其他平台键一起清掉。
- 请求只从 `token` 取令牌（模板另外兼容 `authToken`、`accessToken`）；`useLogout` 去掉了本应用用不到的 `backendLogoutUrl`、`postLogoutUri` 参数。
- 模板没有 Tandem 这层：按人进入用目标成员的 key；按角色进入、以 MSPbots 身份进入用组织级 key，不显示工作台，所选角色映射为空时只显示一句说明；支持会话里的个人凭证类操作由服务端拒绝（403 `impersonation`），页面不另做判断。

## 部署

见 [DEPLOY.md](DEPLOY.md)。镜像由根目录的 `Dockerfile` 构建，不需要私有源的凭据；默认监听 39400，启动时自动迁移；`GET /apps/tandem/api/_version` 返回版本和提交，镜像的健康检查也请求它。`package.json` 的 `name`（`tandem`）和 `id` 是平台目录里的 slug 和 appId，平台的网关按它们判断租户是否装了本应用，不要改。
