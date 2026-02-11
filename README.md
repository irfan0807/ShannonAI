# Shannon AI — Autonomous Pentesting Platform

A full-stack web application that provides a dashboard UI for [Shannon](https://github.com/irfan0807/shannon), the autonomous AI pentester by Keygraph.

## Architecture

```
shannonAI/
├── api/                    # Express.js REST API + WebSocket
│   └── src/
│       ├── index.ts        # Server entry point
│       ├── routes/         # REST endpoints
│       │   ├── pentests.ts # CRUD + start/cancel/report
│       │   ├── configs.ts  # Config file management
│       │   └── repos.ts    # List available repos
│       └── services/
│           ├── temporal.ts  # Temporal workflow client
│           ├── store.ts     # Data store + file operations
│           └── websocket.ts # Real-time progress updates
├── frontend/               # Next.js 16 + Tailwind CSS
│   └── src/
│       ├── app/            # App Router pages
│       │   ├── page.tsx                    # Dashboard
│       │   ├── pentests/page.tsx           # Pentest list
│       │   ├── pentests/new/page.tsx       # Launch new pentest
│       │   ├── pentests/[id]/page.tsx      # Pentest detail + live progress
│       │   ├── pentests/[id]/report/       # Markdown report viewer
│       │   ├── reports/page.tsx            # All completed reports
│       │   ├── configs/page.tsx            # Config editor
│       │   └── repos/page.tsx              # Repository browser
│       ├── components/     # Reusable UI components
│       └── lib/            # API client + utilities
└── shannon-core/           # Cloned Shannon repository
```

## API Endpoints

| Method | Endpoint                    | Description                    |
| ------ | --------------------------- | ------------------------------ |
| GET    | `/api/health`               | Health check                   |
| GET    | `/api/pentests`             | List all pentests              |
| POST   | `/api/pentests`             | Start a new pentest            |
| GET    | `/api/pentests/stats`       | Dashboard statistics           |
| GET    | `/api/pentests/:id`         | Get pentest details + progress |
| POST   | `/api/pentests/:id/cancel`  | Cancel a running pentest       |
| DELETE | `/api/pentests/:id`         | Delete pentest record          |
| GET    | `/api/pentests/:id/report`  | Get markdown report            |
| GET    | `/api/pentests/:id/session` | Get session metrics            |
| GET    | `/api/configs`              | List config files              |
| GET    | `/api/configs/:name`        | Get config content             |
| POST   | `/api/configs`              | Create/update config           |
| DELETE | `/api/configs/:name`        | Delete config                  |
| GET    | `/api/repos`                | List available repositories    |

### WebSocket

Connect to `ws://localhost:3001/ws` for real-time pentest progress:

```json
// Subscribe
{ "type": "subscribe", "workflowId": "shannon-123" }

// Progress updates (server → client)
{ "type": "progress", "workflowId": "shannon-123", "data": { ... } }
```

## Prerequisites

- **Node.js** ≥ 18
- **Docker** (for Shannon's Temporal server & workers)
- **Anthropic API Key**

## Quick Start

### 1. Install dependencies

```bash
cd shannonAI
npm run install:all
```

### 2. Set up Shannon core

```bash
cd shannon-core
cp .env.example .env
# Edit .env and add your ANTHROPIC_API_KEY
```

### 3. Start Shannon infrastructure

```bash
cd shannon-core
./shannon start URL=https://your-app.com REPO=your-repo
```

### 4. Start the API server

```bash
cd api
cp .env.example .env
# Edit .env with your settings
npm run dev
```

### 5. Start the frontend

```bash
cd frontend
npm run dev
```

### 6. Open the dashboard

Visit [http://localhost:3000](http://localhost:3000)

## Development

Run both API and frontend concurrently:

```bash
npm run dev
```

## Features

- 📊 **Dashboard** — Overview of all pentest operations with real-time stats
- 🚀 **Launch Pentests** — Start new security assessments with target URL & repo
- 📡 **Live Progress** — WebSocket-powered real-time phase & agent tracking
- 📋 **Reports** — View and download pentest-grade security reports (Markdown)
- ⚙️ **Config Editor** — Create and manage authentication & scan rule YAML configs
- 📁 **Repository Browser** — View available target repositories

## How It Works

The platform wraps Shannon's Temporal-based workflow engine:

1. **API Layer** connects to Shannon's Temporal server to start/query workflows
2. **Frontend** provides a visual interface with real-time WebSocket updates
3. **Shannon Core** runs the actual pentesting pipeline (recon → vuln analysis → exploitation → reporting)

## License

Shannon Lite is AGPL-3.0. This frontend wrapper is for use with Shannon.
