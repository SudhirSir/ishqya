# ISHQYA — Random Video Chat & Social Discovery

> **Tagline:** *Your next crush is one connection away.*  
> **Category:** Dating · Social Discovery · Random Video Chat · Live Audio Rooms  
> **Audience:** Adults 18+ (India-first, global-ready)

**ISHQYA** is a full-stack, startup-grade social discovery platform combining **1-on-1 Random Video Chat**, **Intentional Dating & Profile Discovery**, **Live Audio Rooms**, **Real-Time Private Messaging**, **AI-Assisted Icebreakers & Safety**, and a **Role-Based Admin & Trust Console**.

---

## Monorepo Structure

```text
├── apps/
│   ├── mobile/          # Expo React Native (iOS & Android + Expo Router)
│   ├── web/             # Next.js 15 User-Facing Web App (www.ishqya.com)
│   ├── admin/           # Next.js 15 Admin & Trust Console (admin.ishqya.com)
│   └── api/             # NestJS Modular Monolith + Prisma + Socket.IO + LiveKit
├── docs/
│   ├── ARCHITECTURE.md  # System & security architecture
│   ├── API.md           # REST & Socket.IO API reference
│   ├── DATABASE_ER.md   # Mermaid ER diagram (27+ normalized tables)
│   ├── TESTING.md       # Test suites & verification guide
│   └── DEPLOYMENT.md    # Production & EAS Build deployment guide
├── .github/workflows/
│   └── ci.yml           # CI pipeline for API, Admin, and Mobile
├── docker-compose.yml   # Local PostgreSQL 16, Redis 7, and MinIO (S3)
└── .env.example         # Environment variable template
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Mobile App** | React Native, Expo SDK 58, TypeScript, Expo Router, Reanimated, Gesture Handler, SVG, Zustand, TanStack Query, Socket.IO Client |
| **Web App** | Next.js 15 (App Router), TypeScript, Tailwind CSS, TanStack Query, Zustand, Socket.IO Client, LiveKit React SDK |
| **Admin Console** | Next.js 15 (App Router), TypeScript, Tailwind CSS, Recharts, React Hook Form, Zod, TanStack Query |
| **Backend API** | Node.js 22, NestJS 11, TypeScript, REST, Socket.IO (`/chat`, `/video-chat`, `/rooms`), Helmet, Throttler |
| **Database & Cache** | PostgreSQL 16, Prisma ORM, Redis 7 (`ioredis`) |
| **Real-Time & Storage** | LiveKit (`livekit-server-sdk` + WebRTC), S3-Compatible Object Storage (`@aws-sdk/client-s3`) |

---

## Core Features

- **18+ Age Assurance & Passwordless OTP Auth**: Strict adult-only gate, rate-limited 6-digit OTPs hashed with SHA-256 in Redis, JWT access/refresh rotation.
- **Privacy-First Profiles**: Sensitive attributes (`showAge`, `showGender`, `showApproximateDistance`, `showOnlineStatus`) are private by default.
- **Discovery & Mutual Matching**: Ranked discovery feed excluding blocked/liked/passed users, with canonical mutual match creation (`Match`, `Connection`, `Notification`).
- **Random Video Chat**: Language-matched Redis queue, mutual-accept invitation flow, and server-issued short-lived LiveKit WebRTC room tokens.
- **Live Audio Rooms**: 8 community categories, `HOST` / `MODERATOR` / `SPEAKER` / `LISTENER` roles, raise-hand requests, and real-time room chat.
- **Private Messaging & Safety**: Socket.IO real-time messaging, typing indicators, read receipts, message requests, unmatch, block, and report workflows.
- **AI Assistance (Advisory Only)**: Tailored icebreakers, bio suggestions, and scam/solicitation safety checks.
- **Admin & Trust Console**: Separate admin authentication with TOTP MFA, 5 RBAC roles (`Super Admin`, `Operations Admin`, `Moderator`, `Support Agent`, `Finance Admin`), privacy-strict call metadata, moderation workflows, idempotent refunds, analytics, and immutable audit logs.

---

## Quick Start

### 1. Environment & Infrastructure
```bash
cp .env.example .env
docker compose up -d
```

### 2. Database Setup & Development Seed
```bash
cd apps/api
npm install
npx prisma migrate dev
npx prisma generate
npx ts-node prisma/seed.ts
```
> Default dev Super Admin seeded by `prisma/seed.ts`: `admin@ishqya.com` / `Admin@123456` (configure `DEV_ADMIN_EMAIL` / `DEV_ADMIN_PASSWORD` in `.env` to override).

### 3. Run the Applications
- **Backend API (`http://localhost:3000/api/v1`)**:
  ```bash
  cd apps/api && npm run start:dev
  ```
- **Main Web App (`http://localhost:3002`)**:
  ```bash
  cd apps/web && npm install --legacy-peer-deps && npm run dev
  ```
- **Admin Console (`http://localhost:3001`)**:
  ```bash
  cd apps/admin && npm install --legacy-peer-deps && npm run dev
  ```
- **Mobile App (`http://localhost:8081`)**:
  ```bash
  cd apps/mobile && npm install --legacy-peer-deps && npm run start
  ```

---

## Documentation

- [Architecture Guide](docs/ARCHITECTURE.md)
- [REST & WebSocket API Reference](docs/API.md)
- [Database ER Diagram](docs/DATABASE_ER.md)
- [Testing & Verification Guide](docs/TESTING.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
