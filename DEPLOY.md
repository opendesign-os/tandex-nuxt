# 部署

按 Dokploy v0.31.8 的界面写，2026-12-04 查阅。“Tandem 第 N 步”指 Tandem 仓库 [DEPLOY.md](https://github.com/opendesign-os/tandem/blob/main/DEPLOY.md) 的步骤。

`ENV` 绝不能设成 `dev`，也不要设 `NUXT_PUBLIC_DEV_TOKEN`：两者都有时，开发令牌不校验签名就能登录。

## 准备

1. Tandem：部署好，记下它的 App Name（Tandem 的 Dokploy 应用页面标题下）。

2. Tandem 网站：建系统级 key `entry`，复制完整的 key（Tandem 第 23 步）。

3. 数据库（数据库管理员执行）：建本应用的库和账号，账号是库的所有者。

   ```bash
   psql "postgres://<管理员>:<密码>@<主机>:<端口>/postgres" -c "CREATE ROLE <用户名> LOGIN PASSWORD '<密码>';" -c "CREATE DATABASE <库名> OWNER <用户名>;"
   ```

4. 本机：取平台的 Logto 配置，记下返回里的 `issuer` 和 `resource`。

   ```bash
   curl https://agent.mspbots.ai/auth/config
   ```

## 在 Dokploy 上部署

5. Dokploy → Projects：进入 Tandem 所在的项目。

6. 项目 → Create Service → Application → Create：

   | 字段 | 值 |
   |---|---|
   | Name | `tandem-entry` |
   | App Name | 默认（后面命令里的 `<App Name>`） |
   | Select a Server | 默认（和 Tandem 同一个集群） |

7. 应用 → General → Provider → Git → Save：

   | 字段 | 值 |
   |---|---|
   | Repository URL | `https://github.com/opendesign-os/tandex-nuxt.git` |
   | Branch | `main` |
   | Build Path | `/` |
   | Watch Paths | 留空 |
   | Enable Submodules | 关 |

   （仓库私有时才需要）照 Tandem 第 18 步配 SSH key，Repository URL 改成 `git@github.com:opendesign-os/tandex-nuxt.git`。

8. 应用 → General → Build Type → Save：

   | 字段 | 值 |
   |---|---|
   | Build Type | Dockerfile |
   | Docker File | `Dockerfile` |
   | Docker Context Path | `.` |
   | Docker Build Stage | 留空 |

9. 应用 → General → Deploy Settings：

    | 字段 | 值 |
    |---|---|
    | Autodeploy | 开 |
    | Clean Cache | 关 |

10. 应用 → Environment → Environment Settings → Save：

    | 变量 | 值 |
    |---|---|
    | `DATABASE_URL` | `postgres://<用户名>:<密码>@<主机>:<端口>/<库名>`（第 3 步；密码的特殊字符做 URL 编码，要 SSL 时接 `?sslmode=require`） |
    | `TANDEM_URL` | `http://<Tandem 的 App Name>:39300`（第 1 步） |
    | `TANDEM_KEY` | 第 2 步的 key |
    | `LOGTO_ISSUER` | `${{project.LOGTO_ISSUER}}`（Dokploy 项目共享变量） |
    | `LOGTO_JWKS_URI` | `${{project.LOGTO_JWKS_URI}}`（Dokploy 项目共享变量） |
    | `NUXT_PUBLIC_ROLES` | 不填（改角色映射时填 JSON，默认 `{"admin":["admin","reviewer"]}`） |

    【需实测】`TANDEM_URL` 按服务名连不通时改成 `http://tasks.<Tandem 的 App Name>:39300`。

11. 应用 → Environment → Build-time Arguments：

    ```
    BASE_URL=/apps/tandem/
    ```

12. 应用 → Environment → Create Environment File：关。

13. 应用 → Domains → Add Domain → Create：

    | 字段 | 值 |
    |---|---|
    | Host | `agent.mspbots.ai` |
    | Path | `/apps/tandem` |
    | Internal Path | 留空 |
    | Strip Path | 关 |
    | Container Port | `39400` |
    | Custom Entrypoint | 关 |
    | HTTPS | 关 |
    | Middlewares | 留空 |

14. 应用 → Advanced → Cluster Settings → Swarm Settings → Health Check：不填，镜像自带。填过的点 Clear → Save Health Check，下次 Deploy 生效。

15. 镜像分发（生产集群有多个节点，必须做）：照 Tandem 第 15 步。漏了这一步时，任务调度到没有镜像的节点上，Deploy 报 `pull access denied`。

16. 应用 → General → Deploy。

17. 自动部署：照 Tandem 第 17 步，仓库换成 `opendesign-os/tandex-nuxt`。

18. 域名入口：`agent.mspbots.ai/apps/tandem/` 转到 Dokploy 主节点的 80（运维配置，见 Tandem 的[基础设施层.md](https://github.com/opendesign-os/tandem/blob/main/docs/layers/基础设施层.md#部署环境的反向代理)）。

19. 平台登记（平台运维执行）：登记进 Apps 目录并装到第一个租户，返回的 `install` 应是 `installed`。其余租户的管理员打开应用时，在跳转到的页面上点 Install。

    ```bash
    curl -s -X POST https://agent.mspbots.ai/apps/mb-platform-setting/api/app-registry \
      -H "Authorization: Bearer <SERVICE_TOKEN>" -H "Content-Type: application/json" \
      -d '{"slug":"tandem","gitUrl":"https://github.com/opendesign-os/tandex-nuxt.git","branch":"main","tenantId":"<租户 ID>","displayName":"Tandem"}'
    ```

    | 占位 | 值 |
    |---|---|
    | `<SERVICE_TOKEN>` | mb-platform-setting 的 `SERVICE_TOKENS` 里的一个 |
    | `<租户 ID>` | 平台令牌里的 `tenantId` |

## 检查

20. Dokploy 主节点：应返回版本 JSON。

    ```bash
    curl -s -H "Host: agent.mspbots.ai" http://127.0.0.1/apps/tandem/api/_version
    ```

21. 本机：应返回版本 JSON。Windows PowerShell 写 `curl.exe`。

    ```bash
    curl -s https://agent.mspbots.ai/apps/tandem/api/_version
    ```

22. 浏览器：打开 `https://agent.mspbots.ai/apps/tandem/`，平台登录后应看到工作台。

## 插件

23. claude.ai 组织插件的配置：

    | 配置 | 值 |
    |---|---|
    | `TANDEM_URL` | `https://tandem.mspbots.ai` |
    | `TANDEM_LOGIN_URL` | `https://agent.mspbots.ai/apps/tandem` |

    `TANDEM_URL` 必须配：插件不内置 Tandem 的地址，没有它时不上报、不登录。`TANDEM_LOGIN_URL` 是会话开始时自动打开的登录地址；员工也可以运行“我的插件”绑定步骤里的 `/tandem-login https://agent.mspbots.ai/apps/tandem`，这条命令的地址由页面所在的地址算出。

## 更新

24. 推送到 `main`：自动部署；没开自动部署时 应用 → General → Deploy。

25. 更换 `TANDEM_KEY`：Tandem 建新 key（Tandem 第 23 步）→ 第 10 步改 `TANDEM_KEY` → Save → Deploy → 在 Tandem 吊销旧 key。

## 常见报错

| 报错 | 处理 |
|---|---|
| 打开后跳到 `mb-platform-setting/not-installed`，显示 `App not found` | 做第 19 步 |
| 跳到 `mb-platform-setting/not-installed`，没有 `App not found` | 这个租户的管理员在该页点 Install |
| 502 `Bad Gateway`，任务反复重启 | 主节点执行 `docker service inspect <App Name> --format '{{json .Spec.TaskTemplate.ContainerSpec.Healthcheck}}'`，不是 `null` 就做第 14 步再 Deploy；急用时执行 `docker service update --no-healthcheck <App Name>` |
| `[database] DATABASE_URL is not set` | 做第 10 步 |
| `[database] permission denied for database <库名>` | 做第 3 步，账号要是库的所有者 |
| `[database] permission denied for schema public` | 做第 3 步，账号要是库的所有者 |
| 接口返回 401 `unauthenticated`，页面反复跳登录 | 核对第 10 步的 `LOGTO_*`；容器里执行 `wget -qO- <LOGTO_ISSUER>/jwks` |
| 接口返回 503 `unavailable` | 容器里执行 `wget -qO- http://<Tandem 的 App Name>:39300/healthz`；核对 `TANDEM_KEY` |
| 接口返回 403 `forbidden` | 换带租户的平台账号；请 Tandem 的系统管理员查组织是否停用 |
| `404 page not found` | 核对第 13 步的 Host 和 Path |
| `pull access denied for …` | 做第 15 步 |

容器里执行命令，在运行它的节点上：

```bash
docker ps --filter "name=<App Name>" --format "{{.Names}}"
docker exec <容器名> <命令>
```
