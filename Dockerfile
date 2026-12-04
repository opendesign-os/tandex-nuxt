# syntax=docker/dockerfile:1.7

FROM node:22-alpine AS builder
WORKDIR /app
ENV CI=true
RUN npm add -g pnpm@12.25.1
COPY . .
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile
ARG APP_NAME=tandem
ARG BASE_URL
RUN BASE_URL="${BASE_URL:-/apps/${APP_NAME}/}" pnpm build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=39400
ARG APP_COMMIT
ARG IMAGE_TAG
ENV GIT_SHA=${APP_COMMIT} BUILD_VERSION=${IMAGE_TAG}
COPY --from=builder /app/.output ./.output
COPY --from=builder /app/server/database/migrations ./server/database/migrations
EXPOSE 39400
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 CMD wget -q -O /dev/null "http://127.0.0.1:${PORT}/apps/tandem/api/_version" || exit 1
CMD ["node", ".output/server/index.mjs"]
