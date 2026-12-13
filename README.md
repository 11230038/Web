# 项目协作与任务管理系统

一个面向课程小组与小型研发团队的协作平台，工程内部代号 Mini Semester Workspace。系统按角色划分数据范围，覆盖登录鉴权、项目管理、任务管理、进度跟踪、总结中心、成员管理与操作审计。

## 技术栈

| 层次 | 选型 |
| --- | --- |
| 前端 | Vue 3 + Vite，组合式 API，单页应用 |
| 后端 | Spring Boot 4 + Spring MVC，JDK 17 |
| 持久层 | MyBatis 注解式 SQL |
| 数据库 | openGauss 5.0（交付部署）；MySQL 8.0.37（开发验证） |
| 鉴权 | 自实现 JWT（HS256），请求头 `token`，有效期 86400 秒 |
| 审计 | Spring AOP + 自定义 `@Log` 注解，写入 `operate_log` |
| 部署 | Docker + Docker Compose，数据库、后端、前端静态站点三容器 |

## 项目结构

```text
Web/
├─ end/                         后端，Spring Boot
│  └─ src/main/java/com/example/end/
│     ├─ controller/            接入层：6 个业务控制器 + 登录接口
│     ├─ service/ + impl/       业务层
│     ├─ mapper/                持久层：6 个 Mapper（注解式 SQL）
│     ├─ pojo/                  实体、分页对象与统一返回体
│     ├─ auth/                  JWT、登录、拦截器、权限判定、口令摘要
│     ├─ audit/                 @Log 注解、审计切面、日志写入器
│     ├─ config/                角色与状态常量、拦截器注册
│     └─ logging/               请求日志与全局异常处理
├─ front/                       前端，Vue 3 + Vite
│  └─ src/
│     ├─ composables/useWorkspaceApp.js   状态与业务逻辑中枢
│     ├─ components/workspace/pages/      8 个业务页面
│     ├─ components/workspace/            弹窗、分页、提示、侧边栏
│     ├─ constants/workspace.js           菜单与角色常量
│     └─ utils/workspace.js               表单空对象与格式化工具
├─ docker-compose.yml           三容器编排
├─ nginx.conf                   前端静态站点与接口代理
└─ .env.example                 数据库口令示例
```

## 角色与权限

| 角色 | role | 数据范围与操作 |
| --- | --- | --- |
| 管理员 | 0 | 查看全部项目、任务、进度、总结；维护成员；分页查看审计日志 |
| 项目负责人 | 1 | 新建项目并自动取得负责人身份；维护项目；新增任务与进度 |
| 普通成员 | 2 | 查看分配给自己的任务；更新本人任务状态；记录进度；查看总结 |

数据范围由服务端 SQL 条件控制：项目负责人按 `project_info.owner_id` 过滤任务，普通成员按 `task_info.assignee_id` 过滤，管理员走全量查询。

## 本地开发

### 环境要求

- Node.js `^20.19.0 || >=22.12.0`
- JDK 17
- Maven 3.9+
- MySQL 8.x（开发验证）或 openGauss 5.0

### 1. 准备数据库

```sql
CREATE DATABASE mini_semester CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

后端启动时会自动执行 `schema.sql` 与 `data.sql`。建表脚本只声明命名约束，数据脚本使用 `INSERT IGNORE`，可重复执行。

### 2. 准备后端配置

```bash
cd end/src/main/resources
cp application.properties.example application.properties
```

按本机数据库修改用户名、口令与地址。该文件已被 `.gitignore` 排除，不纳入版本管理。

### 3. 启动后端

```bash
cd end
mvn spring-boot:run
```

### 4. 启动前端

```bash
cd front
npm install
npm run dev
```

Vite 开发服务器把 7 组接口代理到 `http://127.0.0.1:8080`。

## Docker 部署

部署版本使用 openGauss 容器，后端通过 `org.opengauss.Driver` 连接，建表与数据脚本自动切换为 `schema-opengauss.sql` 与 `data-opengauss.sql`。

```bash
cp .env.example .env          # 修改 DB_PASSWORD
cd front && npm install && npm run build && cd ..
docker compose up -d --build
```

启动后访问 `http://localhost`，后端接口位于 `http://localhost:8080`。数据库数据保存在命名卷 `ogdata` 上，容器重建不会丢失。

## 演示数据

初始化数据包含 10 名成员、3 个项目、6 个任务、4 条进度记录、3 条总结与 23 条审计日志。统一口令为 `123456`（数据库内存放 MD5 摘要）。

| 角色 | 用户名 |
| --- | --- |
| 管理员 | 系统管理员 |
| 项目负责人 | 张晨、李雪、王浩 |
| 普通成员 | 赵敏、钱坤、孙悦、周宁、吴迪、郑佳 |

> 登录名即上表中的中文姓名，与 `data.sql` 保持一致。

## 接口

- `POST /auth/login`，`POST /auth/change-password`
- `/projectInfos`：项目增删改查
- `/taskInfos`：任务增删改查，列表按角色过滤
- `/taskLogs`：进度记录增删改查
- `/taskSummaries`：总结登记、查询与删除
- `/sysUsers`：成员列表、增删改与个人信息维护
- `/operateLogs`：管理员分页查询审计日志

除 `/auth/login` 外，其余接口都需要在请求头中携带 `token`。

## 构建与检查

```bash
# 前端打包
cd front && npm run build

# 后端打包（当前仓库未包含自动化测试）
cd end && mvn package
```

## 说明

- 口令当前仅做一次 MD5，属于后续改进项。
- 业务错误统一放入返回体 `code` 字段，HTTP 状态码与业务码尚未完全对齐。
- 审计日志只增不删，长期运行需要按时间归档。
