FROM node:22-bookworm-slim AS build
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY .babelrc ./
COPY src ./src
COPY scripts/production ./scripts/production
RUN npm ci --no-audit --no-fund --cache /tmp/fixgo-npm-cache \
    && mkdir -p prisma-production/migrations \
    && cp prisma/schema.prisma prisma-production/schema.prisma \
    && cp -a prisma/production-baseline/. prisma-production/migrations/ \
    && npx prisma generate && npm run build && npm prune --omit=dev --no-audit --no-fund --cache /tmp/fixgo-npm-cache \
    && node -e "require('@prisma/client'); require('bcrypt'); require('dotenv/config'); require('fs').rmSync('/tmp/fixgo-npm-cache', { recursive: true })"

FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=production PORT=3000
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir -p /logs && chown node:node /logs
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/prisma ./prisma
COPY --from=build --chown=node:node /app/prisma-production ./prisma-production
COPY --from=build --chown=node:node /app/scripts/production ./scripts/production
COPY --chown=node:node package.json package-lock.json ./
COPY --chown=node:node config/ai01-review.example.json ./config/ai01-review.example.json
USER node
EXPOSE 3000
HEALTHCHECK --interval=20s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health/ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/main.js"]
