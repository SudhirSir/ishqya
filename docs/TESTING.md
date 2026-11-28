# ISHQYA — Testing & Verification Guide

## 1. Backend API (`apps/api`)

Run TypeScript typecheck, ESLint, NestJS build, and Jest unit/security tests:

```bash
cd apps/api
npm run typecheck
npm run lint
npm run build
npm test
```

### Covered Backend Test Suites (15 Suites)
- **Auth & 18+ Gate**: `src/modules/auth/auth.service.spec.ts`
- **Profiles & Privacy Redaction**: `src/modules/profiles/profiles.service.spec.ts`
- **Discovery Ranking**: `src/modules/discovery/discovery.service.spec.ts`
- **Likes & Mutual Matching**: `src/modules/likes/likes.service.spec.ts`
- **Messaging & Requests**: `src/modules/messaging/messaging.service.spec.ts`
- **Connections (Unmatch/Block/Report)**: `src/modules/connections/connections.service.spec.ts`
- **LiveKit Tokens**: `src/modules/livekit/livekit.service.spec.ts`
- **Random Video Chat**: `src/modules/calls/calls.service.spec.ts`
- **Live Audio Rooms**: `src/modules/rooms/rooms.service.spec.ts`
- **Verification & Moderation**: `src/modules/verification/verification.service.spec.ts`, `src/modules/moderation/moderation.service.spec.ts`
- **AI Safety & Icebreakers**: `src/modules/ai/ai.service.spec.ts`
- **Idempotent Payments & Wallet**: `src/modules/payments/payments.service.spec.ts`, `src/modules/wallet/wallet.service.spec.ts`
- **Admin Security & RBAC**: `src/admin/admin-security.spec.ts` (verifies normal-user rejection, RBAC isolation, MFA enforcement, rate limiting, duplicate refund prevention, session invalidation on ban, and call stream privacy).

## 2. Mobile App (`apps/mobile`)

```bash
cd apps/mobile
npm run typecheck
npm run lint
npm test -- --watchAll=false
```

### Covered Mobile Test Suites (3 Suites)
- `__tests__/options.test.ts`: 18+ age boundary & username validation.
- `__tests__/onboardingStore.test.ts`: Private-by-default attribute guarantees.
- `__tests__/ProfileCard.test.tsx`: Age visibility & Like/Pass/SuperLike callbacks.

## 3. Web App (`apps/web`) & Admin Console (`apps/admin`)

```bash
cd apps/web && npm run typecheck && npm run build
cd apps/admin && npm run typecheck && npm run build
```
