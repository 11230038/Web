# 项目环境总览

本文记录 `front` 与 `end` 的实际环境、默认配置、启动方式与容器部署入口。

## 目录对应

- 前端：`front/`
- 后端：`end/`
- 根目录：`Web/`

## 整体技术栈

- 前端：Vue 3 + Vite 7
- 后端：Spring Boot 4 + Spring MVC + MyBatis 注解 SQL
- 数据库：openGauss 5.0（Docker 交付）；MySQL 8.0.37（本地开发）
- 鉴权：自实现 JWT（HS256）
- 构建工具：npm、Maven
- Java 版本：JDK 17
- 容器：Docker + Docker Compose

## 前端环境

### 基础环境

- Node.js：`^20.19.0 || >=22.12.0`
- 包管理：`npm`
- 模块类型：`ES Module`

### 前端依赖

来自 `front/package.json`：

- `vue`：`^3.5.27`
- `vite`：`^7.3.1`
- `@vitejs/plugin-vue`：`^6.0.3`

### 前端脚本

```bash
cd front
npm install
npm run dev
npm run build
npm run preview
```

### 前端代理配置

`vite.config.js` 把以下 7 组请求转发到 `http://127.0.0.1:8080`：

- `/auth`
- `/projectInfos`
- `/taskInfos`
- `/taskLogs`
- `/taskSummaries`
- `/sysUsers`
- `/operateLogs`

前端开发端口使用 Vite 默认值 `5173`。

## 后端环境

### 基础环境

- JDK：`17`
- Maven：`3.9+`
- 打包产物：`end/target/end-0.0.1-SNAPSHOT.jar`
- 服务端口：`8080`

### 后端核心依赖

来自 `end/pom.xml`：

- `spring-boot-starter-parent`：`4.0.2`
- `spring-boot-starter-webmvc`
- `spring-aop`：`7.0.2`
- `aspectjweaver`：`1.9.25.1`
- `mybatis-spring-boot-starter`：`4.0.1`
- `mysql-connector-j`
- `opengauss-jdbc`：`5.0.0`
- `lombok`：`1.18.42`

### 后端脚本

```bash
cd end
mvn spring-boot:run
mvn package
java -jar target/end-0.0.1-SNAPSHOT.jar
```

## 数据库环境

### 本地开发（MySQL）

- 默认库名：`mini_semester`
- 字符集：`utf8mb4`

```sql
CREATE DATABASE mini_semester CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

后端启动时自动执行：

- `end/src/main/resources/schema.sql`
- `end/src/main/resources/data.sql`

### Docker 交付（openGauss）

容器启动后由后端自动执行：

- `end/src/main/resources/schema-opengauss.sql`
- `end/src/main/resources/data-opengauss.sql`

脚本使用 `BIGSERIAL`、`TIMESTAMP`、命名约束与触发器维护 `updated_time`，不使用 MySQL 的 `AUTO_INCREMENT`、`ON UPDATE CURRENT_TIMESTAMP` 和动态外键删除语句。

## 后端配置项

模板文件：`end/src/main/resources/application.properties.example`。

首次运行复制为 `application.properties`：

```properties
spring.datasource.url=${SPRING_DATASOURCE_URL:jdbc:mysql://localhost:3306/mini_semester?useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true}
spring.datasource.username=${SPRING_DATASOURCE_USERNAME:root}
spring.datasource.password=${SPRING_DATASOURCE_PASSWORD:change-me}
spring.datasource.driver-class-name=${SPRING_DATASOURCE_DRIVER_CLASS_NAME:com.mysql.cj.jdbc.Driver}

spring.sql.init.mode=always
spring.sql.init.schema-locations=classpath:schema.sql
spring.sql.init.data-locations=classpath:data.sql

jwt.secret=mini-semester-jwt-secret-change-me
jwt.expire-seconds=86400
```

`application.properties` 已被 `.gitignore` 排除。

## Docker 环境

- `end/Dockerfile`：Maven 多阶段构建，运行阶段仅保留 JRE 与 jar
- `docker-compose.yml`：`db`、`app`、`web` 三容器
- `nginx.conf`：静态站点托管与 7 组接口代理
- `.env.example`：数据库口令模板

启动顺序：

```bash
cp .env.example .env
cd front && npm install && npm run build && cd ..
docker compose up -d --build
```

## 启动顺序建议

1. 本地开发：启动 MySQL → 复制配置文件 → 启动后端 → 启动前端
2. 容器部署：构建前端 `dist` → 执行 `docker compose up -d --build` → 等待数据库健康检查 → 访问 `http://localhost`

## 维护建议

- 数据库口令、JWT 密钥不要写入版本库。
- 生产环境应把口令改为带盐慢哈希。
- 审计日志需要按时间归档或分区。
