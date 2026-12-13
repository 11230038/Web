# Backend

后端基于 Spring Boot + MyBatis，提供登录鉴权、成员、项目、任务、进度记录、总结中心与操作审计。

## 常用命令

```bash
mvn spring-boot:run
mvn package
```

## 关键目录

- `src/main/java/com/example/end/controller/`：接口层
- `src/main/java/com/example/end/service/`：业务层
- `src/main/java/com/example/end/mapper/`：数据访问层
- `src/main/java/com/example/end/auth/`：JWT、登录、权限判定
- `src/main/java/com/example/end/audit/`：审计注解、切面与写入器
- `src/main/resources/`：配置模板、MySQL 与 openGauss 建表/初始化脚本

## 配置

复制 `src/main/resources/application.properties.example` 为 `application.properties`，按本机数据库修改连接信息。该文件不纳入版本管理。

## 数据库脚本

- 本地 MySQL：`schema.sql`、`data.sql`
- Docker openGauss：`schema-opengauss.sql`、`data-opengauss.sql`

更完整的项目说明见根目录 [README.md](../README.md)。
