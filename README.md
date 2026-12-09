# MarketPulse - AI-Powered B2B Sales & Marketing Intelligence Platform

> An enterprise-grade SaaS platform for B2B sales and marketing teams, inspired by Demandbase. Built for software vendors selling ERP solutions to jewellery manufacturers, wholesalers, and retailers.

## 🚀 Features

### Core Platform
- **Account Intelligence** - 360° view of target companies with firmographics, technographics, and engagement history
- **Intent Scoring Engine** - AI-powered buying intent scores (0-100) calculated from 7 activity types with weighted algorithms
- **Contact Management** - Decision-maker identification, lead scoring, and engagement tracking
- **Deal Pipeline** - Visual pipeline management with stage-based forecasting and weighted values
- **Campaign Management** - Multi-channel campaigns with metrics, A/B testing, and ROI tracking
- **Real-time Activity Tracking** - Anonymous visitor identification, session replay, and behavioral analytics
- **Notifications & Tasks** - Real-time alerts, task management, and team collaboration
- **Integrations** - CRM, marketing automation, calendar, and analytics connectors

### Technical Highlights
- **Backend**: Node.js, Express, MongoDB (Mongoose), JWT Auth, Socket.IO, RBAC
- **Frontend**: React 18, Vite, Tailwind CSS, React Router, Recharts, Socket.IO Client
- **Architecture**: Monorepo with workspaces, Docker-ready, microservices-friendly
- **Security**: bcrypt password hashing, JWT access/refresh tokens, role-based access control, audit logging
- **Scalability**: Horizontal scaling ready, database indexing, connection pooling, caching strategies

## 📁 Project Structure

```
marketpulse/
├── backend/                 # Express.js API server
│   ├── config/             # Environment & DB config
│   ├── controllers/        # Route handlers (11 controllers)
│   ├── middleware/         # Auth, RBAC, validation, errors
│   ├── models/             # 11 Mongoose models
│   ├── routes/             # 12 REST API route groups
│   ├── services/           # Business logic (intent scoring, notifications)
│   ├── utils/              # Seed scripts, helpers
│   ├── app.js              # Express + Socket.IO setup
│   └── server.js           # Entry point
├── frontend/               # React.js SPA
│   ├── src/
│   │   ├── api/            # Axios instance & 12 service modules
│   │   ├── components/     # Reusable UI (DataTable, Modal, Sidebar, etc.)
│   │   ├── context/        # AuthContext, SocketContext
│   │   ├── layouts/        # DashboardLayout with sidebar
│   │   ├── pages/          # 13 application pages
│   │   └── utils/          # Formatters, constants
│   └── ...
├── demo-erp-site/          # Standalone tracking demo site
│   └── src/
│       ├── tracking.js     # Client-side event tracking
│       └── App.jsx         # 8 demo pages with tracking
└── docker-compose.yml      # Full stack deployment
```

## 🛠 Quick Start

### Prerequisites
- Node.js 18+
- MongoDB 7+
- npm 9+

### Local Development

```bash
# Clone and navigate
cd marketpulse

# Install all dependencies
npm run install:all

# Copy environment file
cp .env.example .env
# Edit .env with your MongoDB URI and secrets

# Seed database with demo data
npm run seed

# Start all services (backend:5000, frontend:5173, demo:3001)
npm run dev
```

### Docker Deployment

```bash
# Build and start all services
docker-compose up -d --build

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Access Points
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5000/api
- **Demo ERP Site**: http://localhost:3001
- **Health Check**: http://localhost:5000/health

## 🔐 Demo Credentials

After seeding, use these accounts:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@marketpulse.com | Admin@123 |
| Sales Manager | sales.manager@marketpulse.com | Sales@123 |
| Marketing Manager | marketing.manager@marketpulse.com | Marketing@123 |
| Sales Rep 1 | sales.rep1@marketpulse.com | Sales@123 |
| Sales Rep 2 | sales.rep2@marketpulse.com | Sales@123 |
| Marketing Analyst | marketing.analyst@marketpulse.com | Marketing@123 |

## 📊 API Endpoints

### Authentication
```
POST   /api/auth/register          # Register new user
POST   /api/auth/login             # Login
POST   /api/auth/refresh           # Refresh access token
POST   /api/auth/logout            # Logout
GET    /api/auth/me                # Get current user
PUT    /api/auth/profile           # Update profile
PUT    /api/auth/password          # Change password
POST   /api/auth/forgot-password   # Request password reset
POST   /api/auth/reset-password    # Reset password
```

### Companies
```
GET    /api/companies              # List with filters, pagination, search
POST   /api/companies              # Create company
GET    /api/companies/:id          # Get company with relations
PUT    /api/companies/:id          # Update company
DELETE /api/companies/:id          # Deactivate company
POST   /api/companies/:id/recalculate-score  # Recalculate intent
GET    /api/companies/:id/stats    # Company analytics
POST   /api/companies/bulk-update  # Bulk operations
```

### Intent Scores
```
GET    /api/intent-scores          # List all scores
GET    /api/intent-scores/distribution     # Score distribution
GET    /api/intent-scores/high-intent      # High intent companies
GET    /api/intent-scores/trending         # Trending companies
GET    /api/intent-scores/company/:id      # Company intent score
POST   /api/intent-scores/company/:id/recalculate
POST   /api/intent-scores/recalculate-all  # Admin: recalculate all
```

### Deals
```
GET    /api/deals                  # List deals
POST   /api/deals                  # Create deal
GET    /api/deals/pipeline         # Pipeline view by stage
GET    /api/deals/stats            # Deal analytics
POST   /api/deals/:id/activities   # Add deal activity
```

### Dashboard
```
GET    /api/dashboard/overview     # Main dashboard
GET    /api/dashboard/sales        # Sales dashboard
GET    /api/dashboard/marketing    # Marketing dashboard
GET    /api/dashboard/intent       # Intent intelligence dashboard
```

## 🎯 Intent Scoring Algorithm

The intent score (0-100) is calculated from 7 weighted signals:

| Activity | Weight | Description |
|----------|--------|-------------|
| Page View | 1 | Each page view |
| Time on Site | 0.1/min | Per minute engaged |
| Download | 10 | Whitepaper, guide, case study |
| Form Submit | 25 | Contact, demo, newsletter |
| Repeat Visit | 5 | Each unique session beyond first |
| Pricing Page View | 15 | High intent signal |
| Demo Request | 50 | Strongest buying signal |

**Grades**: A (90-100), B (75-89), C (60-74), D (40-59), F (0-39)

**Trends**: Rising (+10+), Stable, Declining (-10+)

**Signals Detected**: Pricing interest, demo requests, repeated visits, high-intent pages, content consumption, form engagement, competitor research, team expansion

## 🔒 Role-Based Access Control

| Role | Companies | Contacts | Deals | Campaigns | Intent Scores | Users |
|------|-----------|----------|-------|-----------|---------------|-------|
| Admin | CRUD | CRUD | CRUD | CRUD | Read/Recalc | CRUD |
| Sales Manager | CRUD | CRUD | CRUD | Read | Read/Recalc | Read |
| Marketing Manager | CRUD | CRUD | Read | CRUD | Read/Recalc | Read |
| Sales Rep | Read/Update | CRUD | CRUD | Read | Read | Read |
| Marketing Analyst | Read | Read | Read | CRUD | Read/Recalc | Read |
| Viewer | Read | Read | Read | Read | Read | Read |

## 🎨 Demo ERP Site Tracking

The standalone demo site (`demo-erp-site/`) demonstrates client-side tracking:

- **Pages**: Home, Features, Pricing, Demo, Resources, Blog, Comparison
- **Events Tracked**: page_view, scroll, click, download, form_start, form_submit, pricing_view, demo_request
- **Auto-identification**: Links anonymous sessions to companies via IP/domain matching
- **Real-time**: Events appear in MarketPulse dashboard within seconds

## 📦 Deployment

### Production Checklist
- [ ] Set strong JWT secrets (32+ chars)
- [ ] Configure MongoDB replica set
- [ ] Enable SSL/TLS certificates
- [ ] Set up reverse proxy (nginx)
- [ ] Configure rate limiting
- [ ] Set up monitoring (PM2, Datadog)
- [ ] Enable database backups
- [ ] Configure CDN for static assets

### Environment Variables
See `.env.example` for all configuration options.

## 🧪 Testing

```bash
# Backend tests
cd backend && npm test

# Frontend tests
cd frontend && npm test

# E2E tests
npm run test:e2e
```

## 📈 Roadmap

- [ ] AI-powered lead recommendations
- [ ] Predictive deal forecasting
- [ ] Advanced segmentation builder
- [ ] Email sequence automation
- [ ] Mobile app (React Native)
- [ ] Marketplace integrations
- [ ] White-label support

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 License

MIT License - see LICENSE file for details.

## 🙏 Acknowledgments

- Inspired by Demandbase, 6sense, and Clearbit
- Built for the Indian jewellery industry ecosystem
- Icons by React Icons, Charts by Chart.js/Recharts

---

**MarketPulse** - Transforming B2B sales intelligence for the jewellery industry 💎