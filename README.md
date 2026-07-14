# Healthcare Facility Assistant — Frontend

A React + TypeScript chat interface for the healthcare-rag-chatbot backend. Talks directly to the deployed AWS Lambda Function URL — no server-side code of its own beyond static file hosting.

Built with Vite for a small, fast bundle (~62KB gzipped) appropriate for a small EC2 instance.

---

## Features

- Chat interface with source citations shown per answer (expandable)
- Live budget indicator (reads the backend's `/budget` endpoint)
- Connection status indicator (polls `/health` every 30s)
- Distinct visual treatment for emergency-redirect responses vs. normal answers
- Responsive — collapses the info sidebar into a drawer on mobile
- Accessible — keyboard-navigable, visible focus states, respects `prefers-reduced-motion`

---

## Local development

### 1. Install dependencies

```bash
npm install
```

### 2. Configure the backend URL

```bash
cp .env.example .env
```

Edit `.env`:
```
VITE_API_BASE_URL=https://your-lambda-url.lambda-url.us-east-1.on.aws
VITE_FACILITY_NAME=Your Facility Name
```

Get `VITE_API_BASE_URL` from your backend's `terraform output lambda_function_url` (strip any trailing slash — the API client handles it either way).

### 3. Run the dev server

```bash
npm run dev
```

Opens at `http://localhost:5173` with hot reload.

### 4. Type-check and build

```bash
npx tsc --noEmit   # type-check only
npm run build       # production build → dist/
```

---

## CORS note

The backend's Lambda Function URL already has CORS configured (`infra/lambda.tf` in the backend repo) to allow requests from any origin (`allow_origins = ["*"]`). If you lock that down to a specific domain later (recommended once you have a real production frontend URL), update it there to match wherever this frontend is actually hosted.

---

## Deploying to EC2

### 1. Launch an EC2 instance

- **Instance type:** `t3.micro` or `t2.micro` is sufficient — this only serves static files
- **AMI:** Ubuntu 22.04 or 24.04 LTS
- **Security group:** allow inbound ports 22 (SSH), 80 (HTTP), and 443 (HTTPS, if you add TLS later)
- Note the instance's public IP or public DNS after it launches

### 2. Initial server setup (one-time)

Copy the `deploy/` folder to the instance and run the setup script:

```bash
scp -i your-key.pem -r deploy ubuntu@<ec2-ip>:/tmp/
ssh -i your-key.pem ubuntu@<ec2-ip>
cd /tmp/deploy
sudo bash setup-ec2.sh
```

This installs nginx, configures it to serve the app as a single-page application, and opens the firewall for HTTP/HTTPS/SSH only.

### 3. Build locally and deploy

From your local machine (not the EC2 instance):

```bash
chmod +x deploy/push-to-ec2.sh
./deploy/push-to-ec2.sh <ec2-public-ip> ~/.ssh/your-key.pem
```

This builds the production bundle and uploads it to the server in one step. Run this again any time you make changes.

### 4. Visit your site

```
http://<ec2-public-ip>
```

### 5. (Recommended) Add a domain + HTTPS

Once you have a domain pointed at the instance's IP, use Certbot to add free TLS:

```bash
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

---

## Project structure

```
.
├── src/
│   ├── App.tsx                  # Main app: chat state, layout
│   ├── App.css                  # All component styling (design tokens as CSS vars)
│   ├── api.ts                   # Fetch wrapper for the backend API
│   ├── types.ts                 # TypeScript types matching the backend's response shapes
│   └── components/
│       ├── DisclaimerBanner.tsx  # Persistent safety disclaimer
│       ├── MessageBubble.tsx     # Chat message + source citations
│       ├── InputBar.tsx          # Question input + send button
│       └── StatusPanel.tsx       # Sidebar: connection status, budget, capabilities
├── deploy/
│   ├── nginx.conf                # nginx site config for the built SPA
│   ├── setup-ec2.sh              # One-time EC2 server setup
│   └── push-to-ec2.sh            # Build + deploy script, run from your local machine
├── .env.example
└── package.json
```

---

## Known limitations

- **No conversation persistence across page reloads.** Chat history lives only in React state — refreshing the page starts a new conversation. This matches the backend's current behavior (no session-based history yet either).
- **No authentication.** Anyone with the URL can use the chatbot, same as the backend's Function URL. Fine for a public-facing facility FAQ bot; add auth if that's ever a requirement.
- **HTTP by default on EC2.** Follow the HTTPS step above before pointing this at real traffic — browsers increasingly warn on or block mixed-content/non-HTTPS sites.
