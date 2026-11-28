# ISHQYA — Deployment Guide

## 1. Prerequisites
- Managed **PostgreSQL 16** (RDS, Neon, Supabase, or Cloud SQL)
- Managed **Redis 7** (ElastiCache, Upstash, or Redis Cloud)
- **S3-Compatible Object Storage** (AWS S3, Cloudflare R2, or MinIO)
- **LiveKit Server** (LiveKit Cloud or self-hosted)
- Required secrets configured via environment variables (never hardcoded):
  - `DATABASE_URL`, `REDIS_URL`
  - `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`
  - `JWT_ADMIN_ACCESS_SECRET`, `JWT_ADMIN_REFRESH_SECRET`
  - `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `EXPO_PUBLIC_LIVEKIT_URL`
  - `S3_ENDPOINT`, `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`

## 2. Backend API (`apps/api`)
Build and deploy using the included `apps/api/Dockerfile`:
```bash
docker build -t ishqya-api -f apps/api/Dockerfile apps/api
npx prisma migrate deploy
```
Set `NODE_ENV=production` so `devOtp` is never returned in API responses and admin cookies use `Secure`.

## 3. Web (`apps/web`) & Admin (`apps/admin`)
Set `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_WS_URL` to your production API domain, then deploy to Vercel, AWS Amplify, or a Node container:
```bash
npm run build
npm run start
```

## 4. Mobile App (`apps/mobile`)
Native camera/microphone/LiveKit WebRTC features require a **Development Build** or **Production Build** via EAS (not Expo Go):
```bash
cd apps/mobile
npm install -g eas-cli
eas build --platform android
eas build --platform ios
```
