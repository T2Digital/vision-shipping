# Multi-stage Enterprise Production Dockerfile for VISION SHIPPING & TRADE (Next.js + Prisma + Baileys WhatsApp)
FROM node:20-alpine AS base
WORKDIR /app
RUN apk add --no-cache libc6-compat openssl git

# 1. Install Dependencies
FROM base AS deps
COPY package.json package-lock.json ./
COPY prisma ./prisma/
COPY scripts ./scripts/
RUN npm install --legacy-peer-deps --no-audit --no-fund

# 2. Build Application
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
RUN node scripts/db-prep.js && node node_modules/prisma/build/index.js generate
RUN npm run build

# 3. Production Runner with Persistent Baileys WhatsApp & Uploads Support
FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
ENV WHATSAPP_SESSION_DIR="/app/.whatsapp-session"

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/scripts ./scripts
COPY --from=builder /app/next.config.mjs ./next.config.mjs

RUN mkdir -p /app/.whatsapp-session /app/public/uploads && \
    chown -R nextjs:nodejs /app/.whatsapp-session /app/public/uploads /app/prisma

USER nextjs

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=25s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/api/health || exit 1

CMD ["npm", "run", "start:prod"]
