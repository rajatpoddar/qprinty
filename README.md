# ezPrint: Cyber Cafe Print Manager 🚀

ezPrint is a production-ready print queue management SaaS explicitly built for cyber cafe owners. Developed by **Poddar Solutions**, it replaces dirty pen-drives and disorganized WhatsApp messaging with a seamless Cloud-Sync Architecture and Mobile QR Scanning.

This repository holds the entire full-stack platform.

---

## 🏗️ System Architecture

1. **Server (`/server`)**: Node.js & Socket.IO backend. Facilitates real-time communication between customers and the cafe operators. Stores files securely using AWS S3 / Cloudflare R2 and meta-data within MongoDB.
2. **Desktop App (`/desktop`)**: Electron + Vanilla JS operator dashboard bridging to the physical local printers utilizing `pdf-to-printer`. Listens to Socket.IO events instantly and calculates total pricing.
3. **Mobile Client (`/mobile`)**: Native web interface delivered statically by the backend server. Customers upload here via QR scan and view beautiful tracking UI. 
4. **Marketing Website (`/website`)**: Next.js 15 Tailwind Landing page engineered for cafe owner conversion. 

---

## ⚙️ Environment Variables

Before deploying, make sure you create a `.env` file either locally or within your hosting platforms. 

### Server Configuration (`/server/.env`)

These must be loaded in the server environment (e.g. Docker, DigitalOcean, Railway).

```env
# Application Core
NODE_ENV=production
PORT=3000

# Security (CORS)
# Array of permitted frontend locations
FRONTEND_URL=https://ezprint.poddarsolutions.com

# Database (MongoDB via Mongoose)
# Used to hold records of Jobs & Cafes (Token generation, Stats)
MONGODB_URI=mongodb+srv://<USER>:<PASS>@<CLOUD-CLUSTER>.mongodb.net/ezprint

# Cloud Storage (AWS S3 or Cloudflare R2)
# Stores files uploaded by customers
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
# The actual endpoint to the bucket (e.g. s3.region.amazonaws.com or XYZ.r2.cloudflarestorage.com)
AWS_ENDPOINT=https://<ACCOUNT_ID>.r2.cloudflarestorage.com
# Use 'auto' or 'us-east-1'
AWS_REGION=auto
S3_BUCKET_NAME=ezprint-bucket
# Required for the mobile status screen to preview/display files, if made public
PUBLIC_S3_URL=https://<CUSTOM_DEV_URL_OR_CF_URL>/ezprint-bucket
```

### Desktop Settings (`/desktop`)
No local `.env` required. The desktop app stores configurations (Server URL, Default Printer, Print Pricing logic) encrypted inside `electron-store` automatically when input by the Cafe Owner via the application Settings UI.

### Website Configuration (`/website`)
No `.env` explicitly required unless utilizing dynamic Next.js features like tracking analytics or form submissions later on. Just build as static:
```bash
npm run build 
npm run start
```

---

## 🚢 Deployment Guide (Dockerize)

The Node.js backend features a production-ready `Dockerfile` and `docker-compose.yml`. 

1. **Provision a Server**: Spin up a Linux VPS (DigitalOcean Droplet, AWS EC2, or Railway App). Make sure Docker & Docker Compose are installed.
2. **Clone the Repo** onto the server.
3. **Set Environment Keys**: Provide a `.env` right next to the `docker-compose.yml`.
4. **Run Server**:
```bash
docker-compose up -d --build
```
Your backend will automatically boot on port `3000` via Alpine Node daemon process and run forever securely. Put Cloudflare or an NGINX reverse-proxy over port `3000` to serve the SSL (`https://...`).

## 🖨️ Building the Desktop Installer (.exe)

When you're ready to share the application with Cafe Owners:

1. `cd desktop`
2. `npm install`
3. To package the code and generate the `.exe` Windows Installer Setup file:
```bash
npm run build
```
The output `.exe` file will be generated in `desktop/dist/` ready to be distributed.

---

### Built with ❤️ by Poddar Solutions
