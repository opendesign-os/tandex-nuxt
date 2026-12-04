# 部署

本应用部署在 Dokploy 上，地址是 `https://agent.mspbots.ai/apps/tandem/`。它必须和平台同源：平台的登录令牌在同源的 `localStorage` 里，`/auth/config`、`/auth/callback` 也由平台在这个域名下提供。每一步写成“在哪：填什么。来源”。

Dokploy 的界面按它的官方文档和 v0.31.8 的源码；Nuxt 4.7.1（Nitro 2.14.0）、drizzle-orm 0.45.4 按本仓库锁定的版本；PgBouncer 按 1.26.1 的文档。均为 2026-12-04 查阅。和 Tandem 相同的 Dokploy 通用设置（构建器、多节点、自动部署、私有仓库）不再重复，见 Tandem 仓库的 [DEPLOY.md](https://github.com/opendesign-os/tandem/blob/main/DEPLOY.md)。

## 一、准备

1. **Tandem**：先按 Tandem 的 DEPLOY.md 部署好，记下它在 Dokploy 里的 App Name（应用页面标题下的灰字）。来源：Tandem 的 Dokploy 应用页面。
2. **Tandem 网站 → 系统 → API key → 新建 API key**：建名为 `entry` 的系统级 key，复制完整的 key，它只显示这一次。来源：Tandem DEPLOY.md 的[“系统级 key”](https://github.com/opendesign-os/tandem/blob/main/DEPLOY.md#系统级-key)。
3. **数据库**：新建本应用自己的库和账号，账号是库的所有者。可以和 Tandem 用同一个 Postgres 实例，但不能共用 Tandem 的库。来源：数据库管理员执行：

   ```bash
   psql "postgres://<管理员>:<密码>@<主机>:<端口>/postgres" -c "CREATE ROLE <用户名> LOGIN PASSWORD '<密码>';" -c "CREATE DATABASE <库名> OWNER <用户名>;"
   ```

   不用像 Tandem 那样手动建 schema、设 `search_path`：表建在这个库的 public 里，迁移记录建在 `drizzle` schema 里，每次启动都要执行 `CREATE SCHEMA IF NOT EXISTS drizzle`，所以账号必须能在库里建 schema，是库的所有者就可以。
4. **npm.mspbots.ai 的凭据**：构建时装私有包 `@mspbots/auth` 要用，值是 npm.mspbots.ai 账号 `用户名:密码` 的 base64。来源：运维，和平台 App Publish 用的构建密钥 `npm_auth` 是同一个值。有账号密码时自己算：

   ```powershell
   [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes('<用户名>:<密码>'))
   ```

5. **平台的 Logto 配置**：执行 `curl https://agent.mspbots.ai/auth/config`，返回里的 `issuer` 是 `LOGTO_ISSUER`，没有这一项时就是 `https://agent.mspbots.ai/oidc`；`resource` 是 `LOGTO_AUDIENCE`，没有时不填，默认 `https://agent.mspbots.ai/api`。来源：平台。

## 二、在 Dokploy 上建应用

6. **Dokploy → Projects**：进入 Tandem 所在的项目，或者 Create Project 新建一个。来源：自定。
7. **Create Service → Application**：Name 填 `tandem-entry`；App Name 保持自动生成；Select a Server 保持默认，和 Tandem 在同一个 Dokploy 集群里，第 11 步的内网地址才通。来源：自定。
8. **General → Provider → Git**：Repository URL 填 `https://github.com/opendesign-os/tandex-nuxt.git`，Branch 填 `main`，Build Path 填 `/`，Watch Paths 留空，Enable Submodules 关 → Save。来源：本仓库。仓库是私有的时，照 Tandem DEPLOY.md 的“改成私有仓库时”配 SSH key，或者用 GitHub App。
9. **General → Build Type**：选 Dockerfile；Docker File 填 `Dockerfile`；Docker Context Path 填 `.`；Docker Build Stage 留空 → Save。来源：本仓库根目录的 Dockerfile。构建要 BuildKit，要求同 Tandem。
10. **General → Deploy Settings**：Autodeploy 开，Clean Cache 关。推送后自动部署的 Webhook 或 GitHub App 照 Tandem DEPLOY.md 的“推送后自动部署”配。
11. **Environment → Environment Settings**：每行一个 `KEY=VALUE`，填下表 → Save。

    | 变量 | 填什么 | 来源 |
    |---|---|---|
    | `PORT` | 不用设 | 镜像默认就是 39400，不用另设 |
    | `DATABASE_URL` | `postgres://<用户名>:<密码>@<主机>:<端口>/<库名>`；需要 SSL 时接 `?sslmode=require` | 第 3 步。密码里的 `@`、`:`、`/`、`#`、`?`、`%` 写成 `%40`、`%3A`、`%2F`、`%23`、`%3F`、`%25`；直接连 Postgres，或者经会话模式的 PgBouncer，不能用事务模式：迁移用会话级的 advisory lock，事务模式下不支持 |
    | `TANDEM_URL` | `http://<Tandem 的 App Name>:39300` | 第 1 步。两个应用都在 Dokploy 的 `dokploy-network` 上，按服务名直接访问 Tandem，不绕前端代理 |
    | `TANDEM_KEY` | `entry` 这把系统级 key | 第 2 步 |
    | `LOGTO_ISSUER` | `https://agent.mspbots.ai/oidc` | 第 5 步 |
    | `LOGTO_AUDIENCE` | 和默认值不同时才填 | 第 5 步 |
    | `NUXT_PUBLIC_ROLES` | 可选，平台角色到 Tandem 角色的映射，JSON，默认 `{"admin":["admin","reviewer"]}` | 平台和 Tandem 的管理员商定 |

    > **`ENV` 不设，绝不能是 `dev`；也不要设 `NUXT_PUBLIC_DEV_TOKEN`。** 两者都有时，服务端对开发令牌只解码、不校验签名。开发令牌是公开的，在 `@mspbots/auth` 里，任何人拿到都能以开发身份进入，开发身份带 `superAdmin`。

    【需实测】按服务名访问走 Swarm 的虚拟 IP，Dokploy 的网络排障文档提到有的环境不通；不通时改成 `http://tasks.<Tandem 的 App Name>:39300`，或者公网地址 `https://tandem.mspbots.ai`。

12. **Environment → Build-time Arguments**：`BASE_URL=/apps/tandem/`。来源：平台给本应用的挂载路径；Dockerfile 默认就是这个值，写上免得被改。`APP_COMMIT`、`IMAGE_TAG` 可选，填了会显示在 `/apps/tandem/api/_version` 里。
13. **Environment → Build-time Secrets**：`npm_auth=<第 4 步的值>`。来源：第 4 步。
14. **Environment → Create Environment File**：关。来源：镜像用不到 `.env`。
15. **Domains → Add Domain**：填下表 → Create。

    | 字段 | 填什么 | 为什么 |
    |---|---|---|
    | Host | `agent.mspbots.ai` | 和平台同源 |
    | Path | `/apps/tandem` | 平台给本应用的挂载路径 |
    | Internal Path | 留空 | 原样转发 |
    | Strip Path | 关 | 应用自己带 `/apps/tandem/` 前缀 |
    | Container Port | `39400` | 第 11 步的 `PORT` |
    | Custom Entrypoint | 关 | 用默认的 80 |
    | HTTPS | 关 | 公司的前端代理负责 agent.mspbots.ai 的 TLS；开着会重定向循环 |
    | Middlewares | 留空 | — |

16. **Advanced → Cluster Settings**：Replicas 填 `1` → Save。集群有多个节点时还要配镜像仓库，或者用 Placement 限定节点，照 Tandem DEPLOY.md 的“多节点集群”。
17. **Advanced → Cluster Settings → Swarm Settings → Health Check**：Test Commands 点 Add Command 加两项，依次填 `CMD-SHELL` 和 `wget -q -O /dev/null http://127.0.0.1:39400/apps/tandem/api/_version || exit 1`；Interval (nanoseconds) 填 `30000000000`；Timeout (nanoseconds) 填 `10000000000`；Start Period (nanoseconds) 填 `30000000000`；Retries 填 `3` → Save Health Check。来源：镜像是 node:22-alpine，自带 wget；`/apps/tandem/api/_version` 是本应用的版本接口。
18. **General → Deploy**：构建并启动。来源：—。Deployments 里看构建日志，Logs 里看运行日志；迁移失败时 Logs 里有一行 `[database] …`，见[常见报错](#常见报错)。

## 三、前端代理

19. **公司的 OpenResty → agent.mspbots.ai 现有的 server**：加下面两段，把 `/apps/tandem/` 转给 Dokploy 主节点的 80。来源：运维；`<Dokploy 主节点内网 IP>` 问运维。

    ```nginx
    location = /apps/tandem {
        return 301 /apps/tandem/;
    }

    location /apps/tandem/ {
        proxy_pass http://<Dokploy 主节点内网 IP>:80;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        client_max_body_size 16m;
        proxy_read_timeout 120s;
    }
    ```

    `proxy_pass` 后面不带路径，`/apps/tandem/…` 原样转过去；`Host` 必须保留，Traefik 按 Host 和路径找到本应用。`client_max_body_size` 和 `proxy_read_timeout` 的取值和 Tandem 一样。这个域名只能由前端代理负责 TLS：按 TCP 透传只能按域名转，会把整个 agent.mspbots.ai 都转走。

## 四、检查

20. **Dokploy 主节点**：执行 `curl -si -H "Host: agent.mspbots.ai" http://127.0.0.1/apps/tandem/api/_version`，返回 200 和版本 JSON 就说明 Traefik 和本应用正常。来源：—。
21. **任意一台电脑**：执行 `curl -s https://agent.mspbots.ai/apps/tandem/api/_version`，同样返回版本 JSON 就说明前端代理也通了。Windows PowerShell 里写 `curl.exe`。
22. **浏览器**：打开 `https://agent.mspbots.ai/apps/tandem/`，跳平台登录后回到页面，能看到工作台。第一次进入时，本应用把租户和成员注册进 Tandem。

## 五、插件

23. **claude.ai 组织插件的配置**：`TANDEM_LOGIN_URL=https://agent.mspbots.ai/apps/tandem`；`TANDEM_URL` 用插件默认的 `https://tandem.mspbots.ai`。来源：本文。员工运行 `/tandem-login` 时打开本应用的 `/authorize` 或 `/device`。

## 六、更新

24. **推送到 main**：Dokploy 自动构建和部署（第 10 步），没开自动部署时在 General 点 Deploy。表结构在启动时自动迁移，有 advisory lock，多个副本同时启动也只执行一次。
25. **更换 `TANDEM_KEY`**：在 Tandem 新建一把系统级 key → 改第 11 步的 `TANDEM_KEY` → Deploy → 在 Tandem 吊销旧 key。来源：`docs/对接方案.md` 的“三级 API key”。库里用旧 key 加密的记录解不开，下次请求自动重新签发。

## 常见报错

| 现象 | 原因 | 处理 |
|---|---|---|
| 构建日志里装 `@mspbots/auth` 报 401 或 404 | 没配 `npm_auth`，或者值不对 | 第 4、13 步 |
| Logs：`[database] DATABASE_URL is not set` | 没配 `DATABASE_URL` | 第 11 步 |
| Logs：`[database] permission denied for database <库名>` | 账号不能在库里建 schema，迁移要建 `drizzle` | 第 3 步，账号做库的所有者 |
| Logs：`[database] permission denied for schema public` | 账号不是库的所有者，PostgreSQL 15 起普通账号不能在 public 里建表 | 第 3 步 |
| 页面一直跳登录，接口返回 401 `unauthenticated` | `LOGTO_ISSUER`、`LOGTO_AUDIENCE` 和令牌对不上，或者容器访问不到 `<LOGTO_ISSUER>/jwks` | 照第 5 步核对；在容器里执行 `wget -qO- <LOGTO_ISSUER>/jwks` |
| 接口返回 503 `unavailable` | 连不上 Tandem，或者 `TANDEM_KEY` 不对（Tandem 返回 401 也报 503） | 在容器里执行 `wget -qO- http://<Tandem 的 App Name>:39300/healthz`；核对第 2 步的 key |
| 接口返回 403 `forbidden` | 平台令牌里没有租户或邮箱，或者这个租户在 Tandem 里被停用了 | 换有租户的账号；请 Tandem 的系统管理员查组织 |
| 502，响应头 `Server: openresty` | 前端代理没加第 19 步的配置，或者本应用没起来 | 先做第 20 步：通了就是前端代理的问题，不通看 Deployments 和 Logs |
| `404 page not found`（Traefik 的） | Domains 的 Host 或 Path 不对，或者前端代理没带原来的 Host | 第 15、19 步 |
| 浏览器提示重定向次数过多 | Domains 开着 HTTPS | 第 15 步关掉 |
| 部署报 `pull access denied for …` | 多节点时容器排到了没有镜像的节点 | 第 16 步 |

在容器里执行命令：在运行它的节点上用 `docker ps --filter "name=<本应用的 App Name>" --format "{{.Names}}"` 查容器名，再 `docker exec <容器名> <命令>`。
