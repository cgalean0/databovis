# syntax=docker/dockerfile:1

# ── Build stage: compile the Spring Boot fat jar ────────────────────
FROM maven:3.9-eclipse-temurin-21@sha256:99e61abcff91a9b1333463bd8451fb18495d6eba9250ac66a338b518f8278320 AS build
WORKDIR /app

# Wrapper + POM first for better layer caching (deps download only when they change).
COPY server/pom.xml .
COPY server/.mvn .mvn
COPY server/mvnw .
RUN chmod +x mvnw

COPY server/src src
RUN ./mvnw -B -DskipTests package

# ── Runtime stage ───────────────────────────────────────────────────
FROM eclipse-temurin:21-jre-alpine@sha256:5d7689f47d670aca766b9503a70bccc2d73b4eb9221ae8f714ae958313c4ce70
WORKDIR /app

RUN addgroup -S app && adduser -S app -G app
COPY --from=build /app/target/gbovi-0.0.1-SNAPSHOT.jar app.jar

USER app
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
