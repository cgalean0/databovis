# syntax=docker/dockerfile:1

# Online demo in ONE container: Spring Boot serves the API and the built SPA.
# In-memory database with the made-up "seed" dataset: every restart goes back to the start.
# There is NO login. Never load real data here.
#
#   docker build -f infra/demo.Dockerfile -t databovis-demo .
#   docker run --rm -p 8080:8080 databovis-demo      ->  http://localhost:8080

FROM node:22-bookworm-slim@sha256:bb1bfa8eeb0ecbb463fc52f1b689d147b73f53cc57ab6cf0d22eb27504e27070 AS client
WORKDIR /app
RUN npm install -g pnpm@11.9.0
COPY client/package.json client/pnpm-lock.yaml client/pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY client/ .
# Areas shown in the user switcher (remove the line to show all of them).
ENV VITE_DEMO_AREAS=PREPARTO,GUACHERA
RUN pnpm build

FROM maven:3.9-eclipse-temurin-21@sha256:99e61abcff91a9b1333463bd8451fb18495d6eba9250ac66a338b518f8278320 AS server
WORKDIR /app
COPY server/pom.xml .
COPY server/.mvn .mvn
COPY server/mvnw .
RUN chmod +x mvnw
COPY server/src src
COPY --from=client /app/dist src/main/resources/static
RUN ./mvnw -B -DskipTests package

FROM eclipse-temurin:21-jre-alpine@sha256:5d7689f47d670aca766b9503a70bccc2d73b4eb9221ae8f714ae958313c4ce70
WORKDIR /app
RUN addgroup -S app && adduser -S app -G app
COPY --from=server /app/target/gbovi-0.0.1-SNAPSHOT.jar app.jar
USER app
# "dev" leaves the API open; "demo" uses H2 in memory; "seed" loads the rich dataset
# (24 months of calves, treatments and recría). The small sample of "demo" is turned off.
ENV SPRING_PROFILES_ACTIVE=dev,demo,seed
ENV APP_DEMO_SEED=false
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=60 -XX:+UseSerialGC -Xss512k"
EXPOSE 8080
# Hosting platforms choose the port through $PORT.
ENTRYPOINT ["sh", "-c", "exec java -jar app.jar --server.port=${PORT:-8080}"]
