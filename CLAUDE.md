# MarketPulse - CLAUDE.md

## Repository Rules

**Always operate on the repo at `/mnt/new_volume1/Marquee Training/AI/Projects/marketpulse`, never the parent `Projects/` folder.**

**Commit and push `main` after each meaningful completed change (not half-finished edits), with short, clear commit messages.**

**Never force-push, rewrite history, or commit `.env`/secrets.**

## Project Overview

MarketPulse - AI-powered B2B Sales & Marketing Intelligence SaaS platform for selling ERP software to jewellery manufacturers, wholesalers, and retailers.

### Tech Stack
- **Monorepo**: npm workspaces (backend, frontend, demo-erp-site)
- **Backend**: Node.js, Express, MongoDB (Mongoose), JWT Auth, Socket.IO, RBAC
- **Frontend**: React 18, Vite, Tailwind CSS, React Router, Recharts, Socket.IO Client
- **Demo ERP**: React + Vite standalone tracking site

### Key Commands
```bash
# Install all dependencies
npm run install:all

# Build all workspaces
npm run build

# Run development servers
npm run dev

# Seed database
npm run seed

# Lint all workspaces
npm run lint
```

### Demo Credentials (after seeding)
| Role | Email | Password |
|------|-------|----------|
| Admin | admin@marketpulse.com | Admin@123 |
| Sales Manager | sales.manager@marketpulse.com | Sales@123 |
| Marketing Manager | marketing.manager@marketpulse.com | Marketing@123 |
| Sales Rep 1 | sales.rep1@marketpulse.com | Sales@123 |
| Sales Rep 2 | sales.rep2@marketpulse.com | Sales@123 |
| Marketing Analyst | marketing.analyst@marketpulse.com | Marketing@123 |