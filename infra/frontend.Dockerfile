# syntax=docker/dockerfile:1

# ── Build stage: install deps and build the Vite SPA ────────────────
# Debian (glibc) image on purpose: pnpm-workspace restricts supported libc to
# glibc, so esbuild/@tailwindcss/oxide native binaries resolve correctly here.
FROM node:22-bookworm-slim@sha256:bb1bfa8eeb0ecbb463fc52f1b689d147b73f53cc57ab6cf0d22eb27504e27070 AS build
WORKDIR /app

RUN npm install -g pnpm@11.9.0

# Manifests first so dependency install is cached across source changes.
COPY client/package.json client/pnpm-lock.yaml client/pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY client/ .
RUN pnpm build

# ── Runtime stage: nginx serves the SPA and proxies /api to the backend ──
# Unprivileged image: runs as uid 101 (non-root) and listens on 8080.
FROM nginxinc/nginx-unprivileged:1.27-alpine@sha256:65e3e85dbaed8ba248841d9d58a899b6197106c23cb0ff1a132b7bfe0547e4c0
COPY infra/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

# Explicit for clarity: the image already defaults to this non-root user.
USER 101
EXPOSE 8080
