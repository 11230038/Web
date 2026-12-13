# 第一阶段：使用 Maven 镜像编译打包
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /src
COPY pom.xml .
RUN mvn -B -q dependency:go-offline
COPY src ./src
RUN mvn -B -q clean package -DskipTests

# 第二阶段：只把产物放进精简的 JRE 镜像
FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /src/target/end-0.0.1-SNAPSHOT.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
