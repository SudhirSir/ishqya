FROM node:22-alpine AS builder
WORKDIR /app

COPY apps/api/package*.json ./
COPY apps/api/prisma ./prisma/
RUN npm ci

COPY apps/api/ ./
RUN npx prisma generate
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma

EXPOSE 3000
CMD ["node", "dist/src/main"]
