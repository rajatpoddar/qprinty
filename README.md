# qPrinty — Cyber Cafe Print Manager

A production-ready, self-hosted print queue management platform built for cyber cafe owners. Customers scan a QR code on their phone, upload files, and track their print job in real time. The cafe operator manages everything from a desktop app.

Built by **Poddar Solutions**.

---

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Local Development](#local-development)
- [Environment Variables](#environment-variables)
- [PocketBase Setup](#pocketbase-setup)
- [Deployment — Synology NAS](#deployment--synology-nas)
- [Deployment — Any Linux Server](#deployment--any-linux-server)
- [Cloudflare & Reverse Proxy](#cloudflare--reverse-proxy)
- [Building the Desktop Installer](#building-the-desktop-installer)
- [How It Works](#how-it-works)
- [API Reference](#api-reference)
- [Updating the App](#updating-the-app)

---

## Overview

qPrinty replaces USB drives and WhatsApp file sharing at cyber cafes with a clean, real-time workflow:

1. Cafe owner runs the **desktop app** on their PC — it shows a QR code.
2. Customer scans the QR code on their phone — opens the **mobile web app**.
3. Customer uploads files (PDF, DOCX, images, etc.) — files go straight to **PocketBase**.
4. Desktop app receives the job instantly via **WebSocket** and shows it in the queue.
5. Operator accepts, prints, and marks it done — customer sees live status updates on their phone.
6. **Admin dashboard** gives the platform owner a bird's-eye view of all cafes and print volume.

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                        Customer                         │
│              Phone → Mobile Web (QR Scan)               │
└───────────────────────┬─────────────────────────────────┘
                        │ HTTP Upload + WebSocket
                        ▼
┌─────────────────────────────────────────────────────────┐
│              Node.js + Express + Socket.IO              │
│                    /server  (port 47821)                │
│                                                         │
│  • REST API for uploads, jobs, cafe management          │
│  • WebSocket for real-time job status events            │
│  • Serves mobile web app at /m/                         │
└───────────┬─────────────────────────┬───────────────────┘
            │                         │
            ▼                         ▼
┌───────────────────┐     ┌───────────────────────────────┐
│   PocketBase      │     │     Desktop App (Electron)    │
│  (External Host)  │     │   Cafe operator's Windows PC  │
│                   │     │                               │
│  • cafes table    │     │  • Receives jobs via WS       │
│  • jobs table     │     │  • Shows QR code              │
│  • File storage   │     │  • Manages print queue        │
└───────────────────┘     │  • Sends to local printer     │
                          └───────────────────────────────┘
                                        
┌─────────────────────────────────────────────────────────┐
│           Admin Dashboard — Next.js (port 47822)        │
│  • Global stats & 30-day print trends                   │
│  • Cafe directory with suspend/activate controls        │
└─────────────────────────────────────────────────────────┘
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Node.js, Express, Socket.IO |
| Database & File Storage | PocketBase (self-hosted) |
| Admin Dashboard | Next.js 16, Tailwind CSS, Recharts |
| Desktop App | Electron, Vanilla JS |
| Mobile Web | Static HTML/CSS/JS (served by backend) |
| Containerization | Docker, Docker Compose |
| DNS & SSL | Cloudflare |

---

## Project Structure

```
qprinty/
├── server/                  # Node.js backend
│   ├── config/
│   │   └── pocketbase.js    # PocketBase client & auth
│   ├── middleware/
│   │   ├── adminAuth.js     # Bearer token auth for admin routes
│   │   ├── checkSuspended.js
│   │   ├── fileValidator.js
│   │   └── rateLimiter.js
│   ├── routes/
│   │   ├── admin.js         # /api/admin/*
│   │   ├── cafe.js          # /api/cafe/*
│   │   └── upload.js        # /api/upload/*, /api/job/*, /api/download/*
│   ├── scripts/
│   │   └── setup-pocketbase.js  # One-time collection setup
│   ├── services/
│   │   ├── cleanup.js       # Periodic expired job cleanup
│   │   ├── queue.js         # All PocketBase job/cafe operations
│   │   └── socket.js        # WebSocket event handlers
│   ├── .env.example
│   ├── Dockerfile
│   ├── package.json
│   └── server.js
├── desktop/                 # Electron desktop app
│   ├── assets/
│   ├── renderer/
│   │   ├── app.js
│   │   └── index.html
│   ├── main.js
│   ├── preload.js
│   └── package.json
├── mobile/                  # Static mobile web app (served by backend)
│   ├── css/
│   ├── js/
│   └── index.html
├── website/                 # Next.js admin dashboard
│   ├── src/app/
│   │   └── admin/
│   ├── Dockerfile
│   └── package.json
├── tests/
│   └── integration.test.js
├── .env                     # Root env for Docker Compose
├── .env.example
└── docker-compose.yml
```

---

## Prerequisites

- **Node.js** v18+ and **npm**
- **PocketBase** instance running (self-hosted or cloud)
- **Docker** + **Docker Compose** (for deployment)
- **Git**

---

## Local Development

### 1. Clone the repo

```bash
git clone https://github.com/rajatpoddar/qprinty
cd qprinty
```

### 2. Set up the server

```bash
cd server
cp .env.example .env
# Edit .env with your PocketBase URL and credentials
npm install
```

### 3. Run the PocketBase collection setup (once only)

```bash
node scripts/setup-pocketbase.js
```

This creates the `cafes` and `jobs` collections in your PocketBase instance.

### 4. Start the server

```bash
node server.js
# Running on http://localhost:3001
```

### 5. Start the admin dashboard

```bash
cd website
npm install
# Create website/.env.local
echo "NEXT_PUBLIC_API_URL=http://localhost:3001/api" > .env.local
npm run dev
# Running on http://localhost:3000
```

### 6. Start the desktop app

```bash
cd desktop
npm install
npm run dev
```

On first launch, the desktop app will prompt for the server URL. Enter `http://localhost:3001`.

### 7. Test the mobile upload page

Once the desktop app is running and connected, it will display a QR code. The mobile page is also accessible directly at:

```
http://localhost:3001/m/?device=<deviceId>
```

---

## Environment Variables

### Server — `server/.env`

| Variable | Description | Example |
|---|---|---|
| `PORT` | Port the server listens on | `3001` |
| `NODE_ENV` | Environment mode | `development` / `production` |
| `FRONTEND_URL` | Allowed CORS origin | `https://admin.palojori.in` |
| `POCKETBASE_URL` | URL of your PocketBase instance | `https://pb.palojori.in` |
| `POCKETBASE_ADMIN_EMAIL` | PocketBase superuser email | `admin@example.com` |
| `POCKETBASE_ADMIN_PASSWORD` | PocketBase superuser password | `strongpassword` |
| `ADMIN_SECRET` | Bearer token for admin dashboard API | `my-secret-token` |

### Root — `.env` (Docker Compose)

| Variable | Description |
|---|---|
| `FRONTEND_URL` | Public URL of the admin dashboard |
| `NEXT_PUBLIC_API_URL` | Public URL of the API (used by Next.js) |
| `POCKETBASE_URL` | PocketBase instance URL |
| `POCKETBASE_ADMIN_EMAIL` | PocketBase superuser email |
| `POCKETBASE_ADMIN_PASSWORD` | PocketBase superuser password |
| `ADMIN_SECRET` | Bearer token for admin dashboard API |

---

## PocketBase Setup

qPrinty uses PocketBase as its database and file storage backend. You need a running PocketBase instance before starting the server.

### Option A — Self-hosted (recommended)

Download PocketBase from [pocketbase.io](https://pocketbase.io/docs/) and run it:

```bash
./pocketbase serve --http="0.0.0.0:8090"
```

Open `http://your-server:8090/_/` to create your admin account on first run.

### Option B — Already hosted

If your PocketBase is already running (e.g. at `https://pb.palojori.in`), just point `POCKETBASE_URL` to it.

### Create collections

After setting your credentials in `.env`, run the setup script once:

```bash
cd server
node scripts/setup-pocketbase.js
```

This creates two collections:

| Collection | Purpose |
|---|---|
| `cafes` | Stores cafe/tenant records — name, owner, pricing, token counter, active status |
| `jobs` | Stores print jobs — files, status, queue position, expiry |

You can verify them in the PocketBase admin UI under Collections.

---

## Deployment — Synology NAS

### 1. Enable SSH on your NAS

`Control Panel → Terminal & SNMP → Enable SSH`

### 2. SSH into your NAS

```bash
ssh admin@<your-nas-ip>
```

### 3. Clone the repo

```bash
cd /volume1
mkdir -p docker && cd docker
git clone https://github.com/rajatpoddar/qprinty ezprint
cd ezprint
```

### 4. Create the root `.env`

```bash
nano .env
```

```env
FRONTEND_URL=https://admin.yourdomain.com
NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api
POCKETBASE_URL=https://pb.yourdomain.com
POCKETBASE_ADMIN_EMAIL=your-admin@email.com
POCKETBASE_ADMIN_PASSWORD=your-strong-password
ADMIN_SECRET=your-super-secret-token
```

### 5. Build and start containers

```bash
docker compose up -d --build
```

Check status:

```bash
docker compose ps
docker compose logs -f
```

### 6. Open firewall ports

`Control Panel → Security → Firewall → Edit Rules`

Allow inbound TCP on ports `47821` and `47822`.

### 7. Set up reverse proxy

`Control Panel → Login Portal → Advanced → Reverse Proxy → Create`

| | Rule 1 (API) | Rule 2 (Admin) |
|---|---|---|
| Source Protocol | HTTPS | HTTPS |
| Source Hostname | `api.yourdomain.com` | `admin.yourdomain.com` |
| Source Port | 443 | 443 |
| Destination Protocol | HTTP | HTTP |
| Destination Hostname | localhost | localhost |
| Destination Port | 47821 | 47822 |

Enable WebSocket support on the API rule: go to `Custom Header → Create → WebSocket`.

---

## Deployment — Any Linux Server

### 1. Install Docker

```bash
curl -fsSL https://get.docker.com | sh
```

### 2. Clone and configure

```bash
git clone https://github.com/rajatpoddar/qprinty
cd qprinty
cp .env.example .env
nano .env   # fill in your values
```

### 3. Start

```bash
docker compose up -d --build
```

### 4. Nginx reverse proxy (optional)

```nginx
server {
    listen 443 ssl;
    server_name api.yourdomain.com;

    location / {
        proxy_pass http://localhost:47821;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }
}

server {
    listen 443 ssl;
    server_name admin.yourdomain.com;

    location / {
        proxy_pass http://localhost:47822;
        proxy_set_header Host $host;
    }
}
```

---

## Cloudflare & Reverse Proxy

If using Cloudflare (recommended):

1. Add two DNS A records pointing to your server's public IP:

| Type | Name | Content | Proxy Status |
|---|---|---|---|
| A | `api` | `your-server-ip` | Proxied (orange cloud) |
| A | `admin` | `your-server-ip` | Proxied (orange cloud) |

2. In Cloudflare → `Network` → enable **WebSockets** (required for real-time job updates).

3. SSL mode: set to **Full** (not Full Strict) if using Synology's self-signed cert, or **Full Strict** if you have a valid cert.

---

## Building the Desktop Installer

To distribute the desktop app to cafe owners as a Windows `.exe` installer:

```bash
cd desktop
npm install
npm run build
```

The installer will be generated at `desktop/dist/ezPrint Desktop Setup x.x.x.exe`.

Before building, make sure the default server URL in `desktop/main.js` points to your production server:

```js
// desktop/main.js
function getServerUrl() {
  return store.get('serverUrl', 'https://api.yourdomain.com');
}
```

Cafe owners install the `.exe`, launch the app, and it connects to your hosted server automatically.

---

## How It Works

### Print Job Lifecycle

```
Customer uploads files
        │
        ▼
Server validates files (type, size, cafe suspension check)
        │
        ▼
Files saved to PocketBase storage
Job record created in PocketBase (status: queued)
        │
        ▼
Desktop app notified via WebSocket (job:new event)
        │
        ▼
Operator reviews → Accepts job
        │  (status: accepted → printing → completed)
        ▼
Customer sees live status on phone via WebSocket
        │
        ▼
Job auto-deleted after 30s grace period
Cleanup service removes expired jobs every 60s
```

### Token System

Each cafe gets a daily-resetting token counter. The first job of the day gets token `001`, the next `002`, and so on. Resets at midnight. This helps operators call out customers by token number.

### File Upload Limits

| Setting | Value |
|---|---|
| Max file size | 20 MB |
| Max files per job | 10 |
| Supported formats | PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, TXT, PNG, JPG, JPEG, WEBP |
| Job expiry | 10 minutes |
| Upload rate limit | 10 uploads/minute per IP |

---

## API Reference

All API routes are prefixed with `/api`.

### Upload & Jobs

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/upload/:deviceId` | Upload files and create a print job |
| `GET` | `/job/:jobId` | Get job status and details |
| `GET` | `/device/:deviceId/status` | Check if a device is online |
| `GET` | `/device/:deviceId/queue` | Get all jobs in a device's queue |
| `GET` | `/download/:jobId/:fileIndex` | Get file download URL |

### Cafe Management

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/cafe/register` | Register a new cafe (called by desktop app) |
| `GET` | `/cafe/:cafeId` | Get cafe details |
| `PUT` | `/cafe/:cafeId` | Update cafe settings |
| `GET` | `/cafe/:cafeId/stats` | Get cafe statistics |

### Admin (requires `Authorization: Bearer <ADMIN_SECRET>`)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/admin/stats` | Global KPIs and 30-day print trends |
| `GET` | `/admin/cafes` | List all cafes |
| `PUT` | `/admin/cafes/:cafeId/toggle` | Suspend or activate a cafe |

### WebSocket Events

| Event | Direction | Description |
|---|---|---|
| `device:register` | Desktop → Server | Register desktop as online device |
| `device:registered` | Server → Desktop | Confirmation of registration |
| `mobile:track` | Mobile → Server | Subscribe to job status updates |
| `job:new` | Server → Desktop | New print job arrived |
| `job:status` | Server → Mobile | Job status update |
| `job:accepted` | Desktop → Server | Operator accepted the job |
| `job:printing` | Desktop → Server | Job is being printed |
| `job:completed` | Desktop → Server | Job finished printing |
| `job:rejected` | Desktop → Server | Operator rejected the job |

---

## Updating the App

### Local

```bash
git pull
cd server && npm install
node server.js
```

### On server (Docker)

```bash
cd /volume1/docker/ezprint
git pull
docker compose up -d --build
```

Only changed layers are rebuilt — subsequent updates are fast.

---

Built with ❤️ by [Poddar Solutions](https://poddarsolutions.com)
