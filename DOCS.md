# Shannon AI Platform — Project Documentation

## Table of Contents

1. [Overview](#1-overview)
2. [Architecture](#2-architecture)
3. [Technology Stack](#3-technology-stack)
4. [How It Works — End-to-End Flow](#4-how-it-works--end-to-end-flow)
5. [Project Structure](#5-project-structure)
6. [Component Deep-Dives](#6-component-deep-dives)
   - [6.1 Frontend (Next.js)](#61-frontend-nextjs)
   - [6.2 API Server (Express)](#62-api-server-express)
   - [6.3 Shannon Core (AI Pentesting Engine)](#63-shannon-core-ai-pentesting-engine)
7. [The Five-Phase Pentesting Pipeline](#7-the-five-phase-pentesting-pipeline)
8. [The 13 Autonomous Agents](#8-the-13-autonomous-agents)
9. [Real-Time Communication (WebSocket)](#9-real-time-communication-websocket)
10. [Configuration System](#10-configuration-system)
11. [Audit & Metrics System](#11-audit--metrics-system)
12. [API Reference](#12-api-reference)
13. [Environment Variables](#13-environment-variables)
14. [Prerequisites](#14-prerequisites)
15. [Setup & Running](#15-setup--running)
16. [Data Flow Diagrams](#16-data-flow-diagrams)

---

## 1. Overview

**Shannon AI** is a full-stack web platform that provides a dashboard UI for [Shannon](https://github.com/KeygraphHQ/shannon), an autonomous AI-powered penetration tester by Keygraph.

Shannon's job is to **break your web application before anyone else does**. It autonomously hunts for attack vectors in your code, then uses a built-in browser to execute real exploits — injection attacks, authentication bypass, XSS, SSRF — to **prove** vulnerabilities are actually exploitable.

This platform wraps Shannon's CLI-based workflow engine with a modern web interface so security teams can:

- **Launch pentests** from a dashboard instead of the command line
- **Monitor progress** in real time via WebSocket-powered live updates
- **View reports** with proven, reproducible exploits in Markdown
- **Manage configurations** (authentication, scan rules) through a visual editor
- **Track history** of all past and running security assessments

---

## 2. Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        User's Browser                           │
│                     http://localhost:3000                        │
└──────────────┬────────────────────────────┬─────────────────────┘
               │  HTTP (REST API)           │  WebSocket (ws://)
               ▼                            ▼
┌──────────────────────────────────────────────────────────────────┐
│                    API Server (Express.js)                        │
│                     http://localhost:3001                         │
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────────┐  │
│  │ Routes       │  │ Services     │  │ WebSocket Server       │  │
│  │ • pentests   │  │ • temporal   │  │ • subscribe/unsubscribe│  │
│  │ • configs    │  │ • store      │  │ • broadcast progress   │  │
│  │ • repos      │  │              │  │ • 5s polling interval  │  │
│  └──────────────┘  └──────┬───────┘  └────────────────────────┘  │
│                           │                                      │
└───────────────────────────┼──────────────────────────────────────┘
                            │  gRPC (Temporal Client SDK)
                            ▼
┌──────────────────────────────────────────────────────────────────┐
│                   Temporal Server (Docker)                        │
│                     localhost:7233 (gRPC)                         │
│                     localhost:8233 (Web UI)                       │
│                                                                  │
│  Durable workflow engine — crash recovery, retry, queryable      │
└──────────────┬───────────────────────────────────────────────────┘
               │  Dispatches activities
               ▼
┌──────────────────────────────────────────────────────────────────┐
│                  Shannon Worker (Docker Container)                │
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────────┐  │
│  │ Claude Agent  │  │ Security     │  │ Playwright Browser     │  │
│  │ SDK          │  │ Tools        │  │ (MCP Integration)      │  │
│  │ (Anthropic)  │  │ • nmap       │  │                        │  │
│  │              │  │ • subfinder  │  │ Executes real exploits  │  │
│  │              │  │ • whatweb    │  │ against target app      │  │
│  └──────────────┘  └──────────────┘  └────────────────────────┘  │
│                                                                  │
│  13 Autonomous Agents — 5 phases — parallel execution            │
└──────────────────────────────────────────────────────────────────┘
               │
               ▼
┌──────────────────────────────────────────────────────────────────┐
│                     Target Web Application                       │
│                  (The app being pentested)                        │
└──────────────────────────────────────────────────────────────────┘
```

---

## 3. Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | Next.js 16, React 19, Tailwind CSS 4 | Dashboard UI with App Router |
| **API** | Express.js 5, TypeScript, WebSocket (ws) | REST API + real-time layer |
| **Orchestration** | Temporal.io | Durable workflow engine with crash recovery |
| **AI Engine** | Anthropic Claude Agent SDK | Autonomous AI agents for pentesting |
| **Browser Automation** | Playwright (via MCP) | Real exploit execution in browser |
| **Security Tools** | nmap, subfinder, whatweb, Schemathesis | Reconnaissance & scanning |
| **Containerization** | Docker + Docker Compose | Worker & Temporal infrastructure |
| **Package Management** | npm + concurrently | Monorepo dev workflow |

---

## 4. How It Works — End-to-End Flow

Here is what happens when a user launches a pentest from the dashboard:

### Step 1: User submits a pentest via the UI
The user fills in a **target URL** (e.g., `https://my-app.com`), selects a **source code repository**, and optionally picks a **config file** (for authentication). They click **"Launch Pentest"**.

### Step 2: Frontend calls the API
The Next.js frontend sends a `POST /api/pentests` request to the Express API with:
```json
{ "url": "https://my-app.com", "repo": "my-app", "config": "my-config.yaml" }
```

### Step 3: API starts a Temporal workflow
The API's `temporal.ts` service connects to the Temporal server (gRPC on port 7233) and starts a `pentestPipelineWorkflow` with a unique workflow ID (e.g., `shannon-1707600000-abc123`). The pentest record is saved to the in-memory store.

### Step 4: Temporal dispatches activities to the worker
The Temporal server durably schedules and dispatches activities to the Shannon worker container. The worker executes the **five-phase pipeline** using 13 autonomous AI agents.

### Step 5: Real-time progress via WebSocket
The frontend opens a WebSocket connection to `ws://localhost:3001/ws` and subscribes to the workflow ID. Every 5 seconds, the API polls Temporal for progress and broadcasts updates to all subscribed clients. The UI shows:
- Current phase (e.g., "Vulnerability Analysis")
- Active agent name (e.g., "XSS vuln agent")
- Progress bar (completed agents / total agents)
- Per-agent cost, duration, and model info

### Step 6: Agents execute the pipeline
Each agent uses the **Claude Agent SDK** with Playwright browser automation to:
- Analyze source code for vulnerabilities
- Scan the running application with security tools
- Attempt real exploits in a browser
- Document findings with proof-of-concept payloads

### Step 7: Report generation
After all exploitation agents complete, the final **Report agent** generates a comprehensive security assessment report in Markdown — with executive summary, CVSS scores, and reproducible exploit steps.

### Step 8: User views the report
The dashboard shows the completed pentest. The user clicks **"View Report"** to read the full Markdown report rendered in the browser.

---

## 5. Project Structure

```
shannonAI/
├── package.json                 # Root — orchestrates all sub-projects
├── setup.sh                     # Install all dependencies
├── start.sh                     # Run the full application
│
├── api/                         # ── Express.js Backend ──────────────
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts             # Server entry: Express + WS setup
│       ├── routes/
│       │   ├── pentests.ts      # CRUD + start/cancel/report endpoints
│       │   ├── configs.ts       # Config file management
│       │   └── repos.ts         # List available repositories
│       ├── services/
│       │   ├── temporal.ts      # Temporal workflow client (gRPC)
│       │   ├── store.ts         # In-memory data store + filesystem
│       │   └── websocket.ts     # Real-time progress broadcasting
│       └── types/
│           └── index.ts         # Shared TypeScript interfaces
│
├── frontend/                    # ── Next.js 16 Frontend ─────────────
│   ├── package.json
│   └── src/
│       ├── app/                 # App Router pages
│       │   ├── page.tsx                       # Dashboard (stats + recent)
│       │   ├── pentests/page.tsx              # Pentest list
│       │   ├── pentests/new/page.tsx          # Launch new pentest form
│       │   ├── pentests/[id]/page.tsx         # Live pentest detail view
│       │   ├── pentests/[id]/report/page.tsx  # Markdown report viewer
│       │   ├── reports/page.tsx               # All completed reports
│       │   ├── configs/page.tsx               # Config editor (YAML)
│       │   └── repos/page.tsx                 # Repository browser
│       ├── components/
│       │   ├── sidebar.tsx          # Navigation sidebar
│       │   ├── stats-grid.tsx       # Dashboard stat cards
│       │   ├── status-badge.tsx     # Status indicator badges
│       │   ├── phase-timeline.tsx   # 5-phase progress timeline
│       │   └── agent-card.tsx       # Per-agent metrics card
│       └── lib/
│           ├── api.ts               # API client + WebSocket helper
│           └── utils.ts             # Formatting utilities
│
└── shannon-core/                # ── Shannon Pentesting Engine ───────
    ├── shannon                  # CLI entrypoint script
    ├── docker-compose.yml       # Temporal + Worker containers
    ├── Dockerfile               # Worker container build
    ├── configs/                 # YAML config files for targets
    ├── prompts/                 # AI prompt templates per agent
    ├── repos/                   # Cloned target repositories
    ├── audit-logs/              # Output: session data + reports
    └── src/
        ├── config-parser.ts       # YAML config parsing + validation
        ├── session-manager.ts     # Agent definitions + execution order
        ├── queue-validation.ts    # Deliverable & prerequisite checks
        ├── error-handling.ts      # Retry logic + error categorization
        ├── tool-checker.ts        # Security tool availability checks
        ├── temporal/              # Temporal orchestration
        │   ├── workflows.ts       # Main pentestPipelineWorkflow
        │   ├── activities.ts      # Activity implementations
        │   ├── worker.ts          # Worker process entry
        │   ├── client.ts          # CLI client for starting
        │   └── query.ts           # Progress query tool
        ├── ai/                    # Claude Agent SDK integration
        │   ├── claude-executor.ts # Agent execution engine
        │   ├── audit-logger.ts    # Crash-safe audit logging
        │   └── progress-manager.ts# Progress tracking
        ├── phases/                # Phase-specific logic
        │   ├── pre-recon.ts       # External tool scans
        │   └── reporting.ts       # Report generation
        └── prompts/
            └── prompt-manager.ts  # Template loading + injection
```

---

## 6. Component Deep-Dives

### 6.1 Frontend (Next.js)

**Framework**: Next.js 16 with App Router, React 19, Tailwind CSS 4

**Pages**:

| Route | File | Purpose |
|-------|------|---------|
| `/` | `app/page.tsx` | Dashboard — stats grid, quick actions, recent pentests |
| `/pentests` | `app/pentests/page.tsx` | List all pentests with status badges |
| `/pentests/new` | `app/pentests/new/page.tsx` | Form to launch a new pentest (URL + repo + config) |
| `/pentests/[id]` | `app/pentests/[id]/page.tsx` | Live detail view — phase timeline, agent cards, metrics |
| `/pentests/[id]/report` | `app/pentests/[id]/report/page.tsx` | Rendered Markdown security report |
| `/reports` | `app/reports/page.tsx` | Browse all completed reports |
| `/configs` | `app/configs/page.tsx` | YAML config editor (create/edit/delete) |
| `/repos` | `app/repos/page.tsx` | Browse available source code repositories |

**Key Components**:
- **`StatsGrid`** — Displays dashboard statistics (total, active, completed, failed pentests)
- **`PhaseTimeline`** — Visual 5-step progress bar showing current phase
- **`AgentCard`** — Shows per-agent status, duration, cost, model used
- **`StatusBadge`** — Color-coded status labels (running, completed, failed, etc.)
- **`Sidebar`** — Navigation with links to all pages

**API Client** (`lib/api.ts`):
- Typed wrapper around `fetch()` for all API endpoints
- `pentestApi` — list, get, start, cancel, delete, getReport, getSession, getStats
- `configApi` — list, get, save, delete
- `repoApi` — list
- `createProgressWebSocket()` — connects to WebSocket and returns typed progress updates

---

### 6.2 API Server (Express)

**Framework**: Express.js 5, TypeScript, `ws` for WebSocket

**Entry Point** (`src/index.ts`):
- Starts HTTP + WebSocket server on port 3001
- CORS configured for frontend origin (default `http://localhost:3000`)
- Mounts three route groups: `/api/pentests`, `/api/configs`, `/api/repos`
- Health check at `GET /api/health`

**Services**:

| Service | File | Responsibility |
|---------|------|---------------|
| **Temporal** | `services/temporal.ts` | gRPC client to Temporal server — start/query/cancel workflows |
| **Store** | `services/store.ts` | In-memory `Map<id, PentestSummary>` + filesystem access to configs, repos, reports, session data |
| **WebSocket** | `services/websocket.ts` | Manages client subscriptions, polls Temporal every 5s, broadcasts progress JSON |

**How the store works**:
- Pentest records are stored in memory (no database). Restarting the API loses history.
- Config files are read/written directly to `shannon-core/configs/` directory.
- Reports are read from `shannon-core/audit-logs/{session}/deliverables/`.
- Repos are listed from `shannon-core/repos/` directory.

---

### 6.3 Shannon Core (AI Pentesting Engine)

Shannon Core is the actual pentesting engine. It runs inside Docker and is orchestrated by Temporal.

**Key Concepts**:
- **Temporal Workflow**: A durable, crash-recoverable orchestration of the 5-phase pipeline
- **Activities**: Individual units of work (running an agent) dispatched by the workflow
- **Worker**: A Docker container that polls Temporal for activities and executes them
- **Claude Agent SDK**: Each agent runs as an autonomous Claude session with browser access

**How a pentest workflow executes**:

```
pentestPipelineWorkflow(input)
│
├── Phase 1: Pre-Reconnaissance (sequential)
│   └── pre-recon agent → nmap, subfinder, whatweb scans + code analysis
│
├── Phase 2: Reconnaissance (sequential)
│   └── recon agent → analyzes findings, maps attack surface
│
├── Phase 3: Vulnerability Analysis (5 agents in PARALLEL)
│   ├── injection-vuln agent
│   ├── xss-vuln agent
│   ├── auth-vuln agent
│   ├── authz-vuln agent
│   └── ssrf-vuln agent
│
├── Phase 4: Exploitation (5 agents in PARALLEL, only if vulns found)
│   ├── injection-exploit agent
│   ├── xss-exploit agent
│   ├── auth-exploit agent
│   ├── authz-exploit agent
│   └── ssrf-exploit agent
│
└── Phase 5: Reporting (sequential)
    └── report agent → generates executive security report
```

---

## 7. The Five-Phase Pentesting Pipeline

| # | Phase | Agents | Execution | Description |
|---|-------|--------|-----------|-------------|
| 1 | **Pre-Reconnaissance** | `pre-recon` | Sequential | Runs external security tools (nmap, subfinder, whatweb) against the target. Performs initial source code analysis to identify potential entry points. |
| 2 | **Reconnaissance** | `recon` | Sequential | Analyzes the pre-recon findings. Maps the complete attack surface. Identifies API endpoints, authentication mechanisms, and data flows. |
| 3 | **Vulnerability Analysis** | `injection-vuln`, `xss-vuln`, `auth-vuln`, `authz-vuln`, `ssrf-vuln` | **Parallel (5x)** | Five specialized agents simultaneously analyze both source code and the running application for their respective vulnerability classes. |
| 4 | **Exploitation** | `injection-exploit`, `xss-exploit`, `auth-exploit`, `authz-exploit`, `ssrf-exploit` | **Parallel (5x)** | Each exploit agent takes the findings from its corresponding vuln agent and attempts to execute real exploits via the browser to prove exploitability. Skipped if no vulnerabilities found. |
| 5 | **Reporting** | `report` | Sequential | Consolidates all findings into an executive-level security report with CVSS scores, business impact analysis, and copy-paste proof-of-concept exploit payloads. |

---

## 8. The 13 Autonomous Agents

| Agent | Display Name | Prerequisites | Phase | Description |
|-------|-------------|---------------|-------|-------------|
| `pre-recon` | Pre-recon agent | — | Pre-Reconnaissance | Network scanning + code analysis |
| `recon` | Recon agent | `pre-recon` | Reconnaissance | Attack surface mapping |
| `injection-vuln` | Injection vuln agent | `recon` | Vulnerability Analysis | SQL injection, command injection detection |
| `xss-vuln` | XSS vuln agent | `recon` | Vulnerability Analysis | Cross-site scripting detection |
| `auth-vuln` | Auth vuln agent | `recon` | Vulnerability Analysis | Authentication bypass detection |
| `authz-vuln` | Authz vuln agent | `recon` | Vulnerability Analysis | Authorization flaw detection |
| `ssrf-vuln` | SSRF vuln agent | `recon` | Vulnerability Analysis | Server-side request forgery detection |
| `injection-exploit` | Injection exploit agent | `injection-vuln` | Exploitation | Proves injection vulnerabilities |
| `xss-exploit` | XSS exploit agent | `xss-vuln` | Exploitation | Proves XSS vulnerabilities |
| `auth-exploit` | Auth exploit agent | `auth-vuln` | Exploitation | Proves auth bypass vulnerabilities |
| `authz-exploit` | Authz exploit agent | `authz-vuln` | Exploitation | Proves authorization vulnerabilities |
| `ssrf-exploit` | SSRF exploit agent | `ssrf-vuln` | Exploitation | Proves SSRF vulnerabilities |
| `report` | Report agent | All exploit agents | Reporting | Generates final security report |

---

## 9. Real-Time Communication (WebSocket)

The WebSocket system provides live progress updates to the frontend:

```
Frontend                    API Server                  Temporal
   │                           │                           │
   │── ws connect ──────────►  │                           │
   │── { subscribe, id } ───►  │                           │
   │                           │                           │
   │                           │── query progress ───────► │
   │                           │◄── progress data ──────── │
   │◄── { progress, data } ──  │                           │
   │                           │                           │
   │    (repeats every 5s)     │                           │
   │                           │                           │
   │                           │── query progress ───────► │
   │                           │◄── status: completed ──── │
   │◄── { progress, done } ──  │                           │
   │                           │  (auto-unsubscribe)       │
```

**Protocol**:
- Client sends: `{ "type": "subscribe", "workflowId": "shannon-123" }`
- Server broadcasts: `{ "type": "progress", "workflowId": "shannon-123", "data": { ... } }`
- Auto-unsubscribes when workflow reaches terminal state (completed/failed/cancelled)

---

## 10. Configuration System

Shannon supports YAML configuration files for customizing pentest behavior:

```yaml
authentication:
  login_type: form              # form | sso | api | basic
  login_url: "https://app.com/login"
  credentials:
    username: "testuser"
    password: "testpassword"
    totp_secret: "JBSWY3DPEHPK3PXP"  # Optional 2FA
  login_flow:                   # Natural language login steps
    - "Type $username into the email field"
    - "Type $password into the password field"
    - "Click 'Sign In'"
  success_condition:
    type: url_contains
    value: "/dashboard"

rules:
  avoid:                        # Endpoints to skip
    - { type: path, url_path: "/logout" }
    - { type: subdomain, url_path: "www" }
  focus:                        # Endpoints to prioritize
    - { type: path, url_path: "/api/v2/user-profile" }
```

Configs are stored at `shannon-core/configs/` and managed via the `/configs` page in the dashboard or the `POST /api/configs` endpoint.

---

## 11. Audit & Metrics System

Every pentest produces a complete audit trail:

```
audit-logs/{hostname}_{sessionId}/
├── session.json          # Comprehensive metrics (timing, cost, model usage)
├── prompts/              # Exact prompts sent to each agent (reproducibility)
├── agents/               # Turn-by-turn execution logs per agent
└── deliverables/         # Final outputs
    └── comprehensive_security_assessment_report.md
```

**Features**:
- **Crash-safe**: Append-only logging with immediate flush (survives kill -9)
- **Atomic writes**: `session.json` uses atomic write (no partial corruption)
- **Concurrency-safe**: `SessionMutex` prevents race conditions during parallel agent execution
- **Per-agent metrics**: Duration, cost, model, number of turns, start/end timestamps

---

## 12. API Reference

### Health

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Health check — returns `{ status: "ok" }` |

### Pentests

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/pentests` | List all pentests (auto-refreshes status from Temporal) |
| `POST` | `/api/pentests` | Start a new pentest — body: `{ url, repo, config?, outputDir?, pipelineTesting? }` |
| `GET` | `/api/pentests/stats` | Dashboard statistics (total, active, completed, failed) |
| `GET` | `/api/pentests/:id` | Get pentest details + live progress |
| `POST` | `/api/pentests/:id/cancel` | Cancel a running pentest |
| `DELETE` | `/api/pentests/:id` | Delete a pentest record |
| `GET` | `/api/pentests/:id/report` | Get the Markdown security report |
| `GET` | `/api/pentests/:id/session` | Get session metrics (timing, cost) |

### Configs

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/configs` | List all config files (`.yaml`/`.yml`) |
| `GET` | `/api/configs/:name` | Get config file content |
| `POST` | `/api/configs` | Create/update config — body: `{ name, content }` |
| `DELETE` | `/api/configs/:name` | Delete a config file |

### Repos

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/repos` | List available source code repositories |

### WebSocket

| Endpoint | Protocol |
|----------|----------|
| `ws://localhost:3001/ws` | WebSocket |

---

## 13. Environment Variables

### API (`api/.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3001` | API server port |
| `TEMPORAL_ADDRESS` | `localhost:7233` | Temporal server gRPC address |
| `SHANNON_CORE_PATH` | `../shannon-core` | Path to Shannon core directory |
| `ANTHROPIC_API_KEY` | — | Anthropic API key (passed to workers) |
| `FRONTEND_URL` | `http://localhost:3000` | CORS allowed origin |

### Shannon Core (`shannon-core/.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `ANTHROPIC_API_KEY` | — | **Required.** Anthropic API key for Claude agents |
| `ANTHROPIC_BASE_URL` | — | Optional: custom API endpoint |
| `CLAUDE_CODE_OAUTH_TOKEN` | — | Alternative auth via OAuth token |
| `ROUTER_DEFAULT` | — | Model name when using router mode |

### Frontend (`frontend/.env.local`)

| Variable | Default | Description |
|----------|---------|-------------|
| `NEXT_PUBLIC_API_URL` | `http://localhost:3001` | API server URL |
| `NEXT_PUBLIC_WS_URL` | `ws://localhost:3001/ws` | WebSocket URL |

---

## 14. Prerequisites

| Requirement | Version | Purpose |
|-------------|---------|---------|
| **Node.js** | ≥ 18 | API + Frontend runtime |
| **npm** | ≥ 9 | Package management |
| **Docker** | Latest | Shannon core infrastructure (Temporal + Workers) |
| **Anthropic API Key** | — | Powers the AI agents (Claude) |

---

## 15. Setup & Running

### Quick Start

```bash
# 1. Install all dependencies (root + api + frontend + shannon-core)
./setup.sh

# 2. Configure your Anthropic API key
#    Edit: api/.env              → set ANTHROPIC_API_KEY
#    Edit: shannon-core/.env     → set ANTHROPIC_API_KEY

# 3. Start the web app (API + Frontend)
./start.sh

# 4. Optionally start Shannon infrastructure (Temporal + Workers)
./start.sh --with-shannon
```

### Manual Commands

```bash
# Install dependencies
npm run install:all

# Start API + Frontend together
npm run dev

# Start individually
cd api && npm run dev          # API on http://localhost:3001
cd frontend && npm run dev     # Frontend on http://localhost:3000

# Start Shannon core
cd shannon-core
./shannon start URL=https://target.com REPO=repo-name

# Monitor Shannon logs
cd shannon-core && ./shannon logs

# Query workflow progress
cd shannon-core && ./shannon query ID=shannon-1234567890

# Stop Shannon
cd shannon-core && ./shannon stop
```

### Ports

| Service | Port | URL |
|---------|------|-----|
| Frontend | 3000 | http://localhost:3000 |
| API Server | 3001 | http://localhost:3001 |
| API WebSocket | 3001 | ws://localhost:3001/ws |
| Temporal gRPC | 7233 | localhost:7233 |
| Temporal Web UI | 8233 | http://localhost:8233 |

---

## 16. Data Flow Diagrams

### Launching a Pentest

```
User clicks "Launch Pentest"
         │
         ▼
  Frontend (page.tsx)
  pentestApi.start({ url, repo, config })
         │
         ▼  POST /api/pentests
  API Route (pentests.ts)
  → validates url + repo
  → calls startPentestWorkflow()
         │
         ▼  gRPC
  Temporal Service (temporal.ts)
  → client.workflow.start('pentestPipelineWorkflow', { ... })
  → returns workflowId
         │
         ▼
  API saves PentestSummary to in-memory store
  → returns { id, workflowId, status: 'running' }
         │
         ▼
  Frontend redirects to /pentests/{id}
  → opens WebSocket subscription
  → receives live progress every 5s
```

### Viewing a Report

```
User clicks "View Report"
         │
         ▼
  Frontend (report/page.tsx)
  pentestApi.getReport(id)
         │
         ▼  GET /api/pentests/:id/report
  API Route (pentests.ts)
  → looks up pentest by ID
  → calls getReport(workflowId)
         │
         ▼
  Store Service (store.ts)
  → reads shannon-core/audit-logs/{session}/deliverables/
    comprehensive_security_assessment_report.md
  → returns markdown string
         │
         ▼
  Frontend renders Markdown with react-markdown
```
