# Atelier Digital — Production & Site Management Platform

A professional full-stack B2B web application for managing production workflows and site monitoring in a luxury interior design company. Built for real-world use: multi-project tracking, AI-powered risk analysis, PDF/Excel reporting, inventory management, and role-based access control.

---

## Features

### Project & Unit Management
- Create and manage multi-unit projects (villas, apartments, commercial spaces)
- Set planned start dates and deadlines — unlocks AI delay alerts
- Per-project PDF and Excel report generation with one-click email delivery

### Production Tracking — Kanban Board
Drag-and-drop Kanban with 5 production statuses:

| Status | Progress |
|---|---|
| Awaiting Plan | 0% |
| In Fabrication | 50% |
| Factory Complete | 75% |
| Delivered | 100% |
| In Installation | 100% |

- Automatic progress calculation on status change
- Material stock deduction when fabrication begins
- Status change log for full auditability

### AI Intelligence & Predictions
- **Risk scoring** (0–100, grade A/B/C/D) per project based on schedule gap and stuck items
- **Velocity forecasting**: items/day rate → estimated completion date + deadline confidence
- **Stuck item detection**: alerts when items are blocked longer than their stage threshold
- **Material depletion forecast**: identifies shortfalls against pending fabrication items
- **Supplier delay prediction**: cross-references historical delays with upcoming installation dates

### Inventory & Stock
- Transit stock management (supplier reception tracking)
- Automatic stock deduction on requirement receipt (atomic transaction)
- Cutting plan sheets (Feuilles de Débit) linked to production items
- Stock completion rate per project and unit

### Reports & Communication
- Professional PDF reports generated with Puppeteer (client-safe: internal notes excluded)
- Excel reports with full unit/item breakdown
- One-click email delivery to clients via SMTP
- Internal vs. client observations strictly separated

### User Management
- JWT authentication with role-based access control (Admin / Manager / Operator)
- Secure password change
- Session management with localStorage token

### PWA
- Installable on mobile/desktop
- Offline queue service for status updates without connectivity

---

## Tech Stack

### Backend
| Layer | Technology |
|---|---|
| Runtime | Node.js 20 |
| Framework | Express 4 |
| Language | TypeScript 5 |
| ORM | Prisma 5 |
| Database | PostgreSQL 16 |
| PDF generation | Puppeteer |
| Excel generation | ExcelJS |
| Email | Nodemailer (Gmail SMTP) |
| Auth | JSON Web Tokens (JWT) |

### Frontend
| Layer | Technology |
|---|---|
| Framework | React 18 |
| Build tool | Vite 5 |
| Language | TypeScript 5 |
| Styling | Tailwind CSS 3 |
| Drag & Drop | @hello-pangea/dnd |
| HTTP client | Axios |
| PWA | Workbox (via vite-plugin-pwa) |

### Infrastructure
| Layer | Technology |
|---|---|
| Containerization | Docker |
| Orchestration | Docker Compose |
| Web server | Nginx (frontend production) |

---

## Quick Start

### Option 1: Docker (Recommended)

```bash
# Clone the repository
git clone <repo-url>
cd atelier-digital

# Build and start all services
make build
make up

# Seed the database with sample data
make seed
```

App available at **http://localhost**

### Option 2: Local Development

#### Backend

```bash
cd backend

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your database credentials and SMTP settings

# Run database migrations
npx prisma migrate dev

# Seed sample data
npm run prisma:seed

# Start dev server
npm run dev
```

Backend available at **http://localhost:3001**

#### Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```

Frontend available at **http://localhost:5173**

---

## Project Structure

```
.
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma          # Database schema + relations
│   │   ├── seed.ts                # Sample data seeder
│   │   └── migrations/            # Prisma migration history
│   ├── src/
│   │   ├── config/
│   │   │   └── database.ts        # Prisma client singleton
│   │   ├── controllers/           # Request handlers
│   │   ├── middleware/
│   │   │   └── auth.middleware.ts # JWT verification + RBAC
│   │   ├── routes/                # Express route definitions
│   │   ├── services/
│   │   │   ├── intelligence.service.ts  # AI risk scoring & forecasting
│   │   │   ├── predictive.service.ts    # Supplier delay prediction
│   │   │   ├── pdf.service.ts           # Puppeteer PDF generation
│   │   │   ├── excel.service.ts         # ExcelJS report generation
│   │   │   └── email.service.ts         # Nodemailer email delivery
│   │   ├── types/
│   │   └── server.ts              # Express app entry point
│   ├── .env.example               # Environment variable template
│   ├── Dockerfile
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/            # React UI components
│   │   ├── context/
│   │   │   └── AuthContext.tsx    # Global auth state
│   │   ├── pages/
│   │   │   └── LoginPage.tsx
│   │   ├── services/
│   │   │   ├── api.service.ts     # Axios API client
│   │   │   └── offlineQueue.service.ts
│   │   ├── types/
│   │   │   └── index.ts           # Shared TypeScript types
│   │   └── App.tsx                # Root component + routing
│   ├── nginx.conf                 # Production Nginx config
│   ├── Dockerfile
│   └── package.json
│
├── docker-compose.yml             # Full stack orchestration
├── Makefile                       # Developer shortcuts
├── DOCKER.md                      # Docker deployment guide
└── README.md
```

---

## Environment Variables

Copy `backend/.env.example` to `backend/.env` and fill in your values:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/atelier_digital_db?schema=public"
PORT=3001
NODE_ENV=development

JWT_SECRET=your-long-random-secret
JWT_EXPIRES_IN=7d

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your.email@gmail.com
SMTP_PASS=your_gmail_app_password
SMTP_FROM="Atelier Digital <your.email@gmail.com>"

MANAGER_EMAIL=manager@yourcompany.com
```

> **Gmail App Password**: generate one at [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords) — never use your main account password.

---

## API Overview

| Resource | Endpoints |
|---|---|
| Auth | `POST /api/auth/login`, `PUT /api/auth/change-password` |
| Projects | `GET /POST /PUT /DELETE /api/projects/:id` |
| Units | `GET /POST /PUT /DELETE /api/units/:id`, `/report`, `/report-excel` |
| Production Items | CRUD + `PATCH /api/production-items/:id/status` |
| Observations | Per item and per unit |
| Materials | CRUD — wood stock management |
| Debit Sheets | Cutting plan sheets linked to units/items |
| Inventory | Transit stock items |
| Project Requirements | Per-unit supplier requirements + reception |
| Stats | `/api/stats/efficiency`, `/stats/logistics`, `/stats/predictions`, `/stats/intelligence` |

---

## Make Commands

```bash
make help          # Show all available commands
make up            # Start all services
make down          # Stop all services
make build         # Build Docker images
make logs          # Stream logs from all services
make restart       # Restart all services
make seed          # Seed database with sample data
make clean         # Remove containers and volumes
make shell-backend # Shell into backend container
make shell-db      # PostgreSQL console
```

---

## Security Notes

- Internal observations are **never** included in client-facing PDFs or Excel exports
- JWT tokens are validated on every protected request
- Gmail credentials must use an App Password, not the account password
- Never commit `.env` files — use `.env.example` as the template

---

## License

Proprietary — All rights reserved.
