# OpsPulse — Employee SLA & Performance Monitoring Portal

OpsPulse is an enterprise-grade full-stack SaaS portal that aggregates helpdesk metrics, tracks agent productivity, configures service-level covenants, and deploys **Gemini AI Predictive analysis** to flag employee burnout stresses and future SLA failures.

---

## 🚀 Key Architectural Pillars

1. **Analytical Performance Dashboards** (Recharts)
   - Real-time SLA breach trackers categorized by support groups.
   - Severity Level Shares (Low, Medium, High, Urgent tickets).
   - Speed indicators for resolution times.

2. **Server-Side Gemini AI Intelligence Hub** (`@google/genai`)
   - **Workload Stress & Burnout Telemetry:** Compiles agent resolve quotas to predict imminent overload or churn.
   - **SLA Breach Warnings:** Flags overdue tickets with high probability indexes of compliance violations.
   - **Tactical Advisors:** Drafts structured empathetic suggestions to guide Team Leads in stress management.

3. **Freshdesk API Sync Layer** (Full-Stack Express proxy)
   - Handshake verifiers with encoded Agent API keys which encrypt keys with AES-256 standards.
   - Rate limiting guards ensuring remaining quotas aren't congested.
   - Local DB sandbox fallbacks so full testing is functional offline.

4. **Simulated SSO Role-Based Access controls** (Clerk)
   - Route protection matching Super Admin, Operations Managers, Team Leads, and Employees.
   - Dynamic tab availability reflecting active role capabilities.

---

## 🛠️ Complete Technical Stack

| Area | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite, Tailwind CSS v4, Lucide Icons, Recharts |
| **Backend** | Express Node.js engine, TSX Loader, ESBuild bundling |
| **AI Models** | `@google/genai` (utilizing `gemini-3.5-flash`) |
| **Production Target** | Next.js 15 App Router, Prisma ORM, PostgreSQL database, Clerk SSO |

---

## 📁 Repository Directory Map

```text
/
├── prisma/
│   └── schema.prisma        # Production-grade Prisma models (Users, Tickets, Performance, Audit logs)
├── src/
│   ├── components/
│   │   ├── Sidebar.tsx      # Navigation panel, Role Simulator, alert indices
│   │   ├── KPICards.tsx     # KPI counters (SLA %, open backlog, speed averages)
│   │   ├── DashboardView.tsx# Recharts visual charts, filters, ticket ingest simulator
│   │   ├── PerformanceView.tsx # Leaderboard roster, AI Deep Diagnosis panel
│   │   ├── SlaSettingsView.tsx # SLA severity thresholds konfigurator
│   │   ├── FreshdeskSettingsView.tsx # API endpoints domain/key connection verifier
│   │   ├── ReportsView.tsx  # Document export canvas, native CSV blob builder
│   │   └── AuditsView.tsx   # Immuntable audit ledger
│   ├── types.ts             # Strict typescript contracts
│   ├── App.tsx              # Main coordinate UI & context state shell
│   ├── index.css            # Styles, Inter & JetBrains Mono font sets, cubic animations
│   └── main.tsx             # Application mount node
├── .env.example             # Telemetry credentials example
├── Dockerfile               # Multi-stage optimized Node build compilation
├── server.ts                # Express backend routing table & static assets handler
├── package.json             # Bundle tasks configuration
└── README.md                # Deployment manual
```

---

## 🛠️ Step-by-Step Production Deployment Guide

Ready to release to a cloud environment (e.g. AWS, Vercel, Heroku, or GCP Cloud Run)? Follow these steps:

### 1. Database Provisioning
Configure a hosted PostgreSQL database (e.g. Supabase, AWS RDS, Neon) and copy your connection string:
```bash
DATABASE_URL="postgresql://username:password@hostname:5432/opspulse?sslmode=require"
```

Configure Prisma client generation and sync schemas:
```bash
npx prisma generate
npx prisma db push
```

### 2. Environment Variables Configuration (`.env`)
Create an active `.env` file referencing variables from `.env.example`:
```env
# Database Credentials
DATABASE_URL="YOUR_POSTGRESQL_CONNECTION_STRING"

# Gemini Cognitive Services
GEMINI_API_KEY="YOUR_GOOGLE_AI_STUDIO_API_KEY"

# JWT Auth Credentials
CLERK_SECRET_KEY="YOUR_CLERK_SECRET_KEY"
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="YOUR_CLERK_PUBLISHABLE_KEY"
```

### 3. Container Deployment (Docker setup)
Build your container image:
```bash
docker build -t opspulse-portal:latest .
```

Verify the image running locally:
```bash
docker run -p 3000:3000 --env-file .env opspulse-portal:latest
```

---

## 🤝 GDPR & Rate-Limitation Compliance

- **Rate-Limits protection:** Under severe load, OpsPulse automatically throttles requests to Freshdesk to prevent host API locks.
- **Crypto key storage:** Credentials are encrypted on storage.
- **Personal Log masking:** Employee email metrics are abstracted for audit purposes to comply with general data privacy policies.
