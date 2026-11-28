# ISHQYA — Testing & Deployment Guide

## 1. Local Infrastructure
```bash
cp .env.example .env
docker compose up -d
cd apps/api
npx prisma migrate dev
npx prisma generate
```

## 2. Running Applications
- **Backend API (`http://localhost:3000/api/v1`)**: `cd apps/api && npm run start:dev`
- **Admin Console (`http://localhost:3001`)**: `cd apps/admin && npm run dev`
- **Mobile / Web (`http://localhost:8081`)**: `cd apps/mobile && npm run start` (or `npm run web`)

## 3. Running Verification Suites
- **API**: `cd apps/api && npm run typecheck && npm run lint && npm run build && npm test`
- **Admin**: `cd apps/admin && npm run typecheck && npm run build`
- **Mobile**: `cd apps/mobile && npm run typecheck && npm run lint && npm test -- --watchAll=false`
