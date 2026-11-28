# ISHQYA 💜
### Your next crush is one connection away.

**Meet. Chat. Flirt. Connect.**

ISHQYA is a next-generation social discovery platform designed to bring people closer through spontaneous conversations, meaningful connections, and real-time interactions.

Whether someone is looking for a new friend, a romantic connection, a fun conversation, or simply someone to talk to, ISHQYA makes discovering people more natural and engaging.

It brings together random video conversations, voice interactions, dating, social discovery, messaging, and live audio communities in one unified platform.

---

## ✨ What is ISHQYA?

ISHQYA is more than a traditional dating app or random video chat application. It combines the excitement of meeting someone new with the ability to build meaningful connections over time.

Users can discover profiles, connect with people through random video or voice conversations, build relationships, exchange messages, and participate in live audio rooms.

**One platform. Multiple ways to connect.**

## 🚀 Core Features

### 🎥 ISHQYA Connect — Random Video Conversations
- Discover and connect with new people through random video matching.
- Real-time audio and video communication.
- Interest- and preference-based matching.
- Mute, camera controls, and camera switching.
- Skip or move to the next connection.
- Report and block functionality.
- Connection status and call duration indicators.

### 🎙️ Voice Connections
- Meet people through spontaneous voice conversations.
- Real-time voice communication.
- Mutual consent before connecting.
- Discover people without turning on your camera.

### 💜 Discover & Match
- Explore profiles and discover new people.
- Like and match with people.
- Interest-based recommendations.
- Personalised discovery preferences.
- Relationship intentions and profile details.

### 💬 Real-Time Messaging
- One-to-one conversations.
- Match-based messaging.
- Text messages and supported attachments.
- Typing indicators and read receipts.
- Message reactions.
- User blocking and reporting.

### 🔴 Live Audio Rooms
- Join public and private audio rooms.
- Create rooms and invite participants.
- Host, co-host, moderator, speaker, and listener roles.
- Raise-hand functionality.
- Real-time reactions and room moderation.

### 👤 Personal Profiles
- Customisable profile and photos.
- Bio, interests, and languages.
- Relationship preferences.
- Privacy and account settings.
- Verification support.

### 🔔 Notifications
- New matches and likes.
- Incoming messages.
- Connection requests.
- Live room notifications.
- Important account updates.

## 🛡️ Safety & Privacy

ISHQYA is being designed with user safety and privacy as core product requirements.

- 18+ platform eligibility and age assurance.
- Report and block controls.
- Moderation and abuse-report workflows.
- Secure authentication and authorisation.
- Privacy-conscious communication infrastructure.
- No silent recording of private video calls.
- Controlled administrative access.
- Secure account deletion workflows.

## 🧑‍💻 Technology Stack

| Layer | Technology |
|---|---|
| Mobile Application | React Native, Expo, TypeScript |
| Web Application | Next.js, React, TypeScript |
| Admin Dashboard | Next.js, TypeScript |
| Backend | NestJS, Node.js |
| API Architecture | REST APIs |
| Real-Time Communication | Socket.IO |
| Video & Audio | LiveKit |
| Database | PostgreSQL |
| ORM | Prisma |
| Caching & Queues | Redis |
| UI Styling | Tailwind CSS |
| File Storage | S3-compatible object storage |
| Push Notifications | Firebase Cloud Messaging, APNs |
| Deployment | Docker, Cloud Infrastructure |

## 🏗️ System Architecture

ISHQYA follows a modular architecture designed to support multiple client applications while maintaining a shared backend and data layer.

```text
                  ISHQYA PLATFORM
                         |
          +--------------+--------------+
          |              |              |
      Mobile App      Web App       Admin Panel
      React Native    Next.js        Next.js
          |              |              |
          +--------------+--------------+
                         |
                    NestJS API
                         |
       +-----------------+------------------+
       |                 |                  |
   PostgreSQL          Redis             Socket.IO
   Prisma ORM        Cache/Queues       Real-Time Events
       |                                    |
       +----------------+-------------------+
                        |
                 LiveKit Infrastructure
                  Video / Voice / Rooms
```

**Architecture principles:**
- Shared backend for mobile and web applications.
- Separate administrative authentication and permissions.
- Modular backend domains for independent feature development.
- PostgreSQL as the source of truth for persistent data.
- Redis for transient state, caching, and queues.
- LiveKit for real-time audio/video infrastructure.

## 📁 Project Structure

```text
ishqya/
│
├── apps/
│   ├── mobile/              # React Native mobile application
│   ├── web/                 # User-facing web application
│   ├── admin/               # Admin dashboard
│   └── api/                 # NestJS backend
│
├── packages/
│   ├── shared-types/        # Shared TypeScript types
│   ├── validation/          # Shared validation schemas
│   ├── config/              # Shared configurations
│   └── ui/                  # Reusable UI components
│
├── infrastructure/
│   ├── docker/
│   └── scripts/
│
├── docs/
│   ├── architecture/
│   ├── database/
│   ├── api/
│   ├── security/
│   └── deployment/
│
├── README.md
└── package.json
```

## ⚙️ Getting Started

### Prerequisites

Make sure you have the following installed:

- Node.js (LTS)
- npm or pnpm
- PostgreSQL
- Redis
- Git
- Docker (recommended)

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/ISHQYA.git
cd ISHQYA
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Configure Environment Variables

Create the required `.env` files using the provided environment examples.

Example configuration:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/ishqya"
REDIS_URL="redis://localhost:6379"

JWT_SECRET="your-secure-secret"
LIVEKIT_URL="your-livekit-url"
LIVEKIT_API_KEY="your-livekit-api-key"
LIVEKIT_API_SECRET="your-livekit-api-secret"

S3_BUCKET="your-bucket"
S3_ACCESS_KEY="your-access-key"
S3_SECRET_KEY="your-secret-key"
```

**Important:** Never commit real secrets, API keys, credentials, or production environment files to GitHub.

### 4. Database Setup

```bash
pnpm prisma generate
pnpm prisma migrate dev
```

### 5. Start Development

Run the relevant workspace applications using the scripts defined in the root `package.json`.

```bash
pnpm dev
```

> Setup commands may vary depending on the final workspace scripts and package configuration.

## 💎 Platform Monetisation

ISHQYA is designed to support a freemium business model.

**Free Experience**
- Basic profile creation.
- Profile discovery.
- Basic matching.
- Limited random connections.
- Messaging and public room access, subject to platform rules.

**Premium Experience**
- Advanced discovery filters.
- Additional connection opportunities.
- Profile boosts.
- Super likes.
- Premium experiences and features.

Additional monetisation opportunities may include virtual gifts and room-based subscriptions, subject to applicable platform and payment policies.

## 🛠️ Admin & Moderation

The administrative platform is designed to provide operational control and platform insights.

Planned capabilities include:
- User management.
- Reports and moderation cases.
- Verification workflows.
- Live room management.
- Subscription and transaction monitoring.
- Analytics and engagement metrics.
- Admin roles and permissions.
- Audit logs and platform settings.

## 🗺️ Development Roadmap

| Phase | Focus |
|---|---|
| Phase 1 | Project foundation, authentication, database and profiles |
| Phase 2 | Discovery, likes, matching and preferences |
| Phase 3 | Random video and voice connections |
| Phase 4 | Real-time messaging and notifications |
| Phase 5 | Live audio rooms and communities |
| Phase 6 | Admin dashboard and moderation |
| Phase 7 | Payments, subscriptions and premium features |
| Phase 8 | Security, testing, optimisation and deployment |

*Roadmap items represent planned development areas and are not necessarily available in the current release.*

## 🔐 Security Principles

ISHQYA aims to follow secure software development practices:

- Authentication and role-based access control.
- Server-side validation and authorisation.
- Rate limiting and abuse prevention.
- Secure token and session management.
- Payment verification through trusted server-side webhooks.
- Protected media access.
- Audit trails for sensitive administrative actions.

## 🤝 Contributing

Contributions, suggestions, and feedback are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Implement your changes.
4. Add or update tests.
5. Submit a pull request with a clear description.

## 📌 Project Status

**ISHQYA is under active development.**

The platform is being developed with a focus on scalable architecture, real-time communication, user experience, and responsible social discovery.

Features, APIs, and implementation details may evolve as development progresses.

## 📄 License

License information will be added before public distribution. All rights reserved unless a license is explicitly published in this repository.

---

<p align="center">
  <strong>ISHQYA 💜</strong><br/>
  Your next crush is one connection away.
  <br/><br/>
  <em>Meet. Chat. Flirt. Connect.</em>
</p>
