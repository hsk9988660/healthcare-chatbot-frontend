# Healthcare Facility Assistant — Frontend

A React + TypeScript chat interface for the [healthcare-rag-chatbot](https://github.com/hsk9988660/healthcare-rag-chatbot) backend. Talks directly to the deployed AWS Lambda Function URL — no server-side code of its own beyond static file hosting.

Built with Vite for a small, fast bundle (~62KB gzipped) appropriate for a small EC2 instance.

> This is a standalone repository, separate from the backend (`healthcare-rag-chatbot`). It only needs the backend's Lambda Function URL — no shared code, no shared deploy pipeline.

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

Requires **Node.js 20.19+ or 22.12+** (Vite 8 needs a `node:util` export that Node 18 doesn't have). If you hit a `styleText` import error from `rolldown`, that means your Node version is too old — upgrade before continuing.

### 2. Configure the backend URL

```bash
cp .env.example .env
```

Edit `.env`:
```
VITE_API_BASE_URL=https://your-lambda-url.lambda-url.us-east-1.on.aws
VITE_FACILITY_NAME=Your Facility Name
```

Get `VITE_API_BASE_URL` from the backend repo's `terraform output lambda_function_url` (strip any trailing slash — the API client handles it either way).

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

The backend's Lambda Function URL has CORS configured (`infra/lambda.tf` in the backend repo) to allow requests from any origin (`allow_origins = ["*"]`). Once this frontend has a stable URL (EC2 IP, or better, a real domain), consider locking that down to just this frontend's origin instead of `"*"`.

---

## Deploying to EC2

These steps assume **Amazon Linux 2023** (what this project was actually deployed and verified on). If you launch an Ubuntu instance instead, the package manager commands differ (`apt-get` instead of `dnf`, `www-data` instead of `nginx` as the service user) — see the note at the end of this section.

### 1. Launch an EC2 instance

- **Instance type:** `t3.micro` or `t2.micro` is sufficient — this only serves static files
- **AMI:** Amazon Linux 2023
- **Key pair:** create one (`.pem` file) if you don't already have one — download it and **do not commit it to git** (already covered by `.gitignore`)
- **Security group:** allow inbound port 22 (SSH, ideally restricted to "My IP" rather than "Anywhere"), port 80 (HTTP), and 443 (HTTPS, if you add TLS later)
- Note the instance's **public IPv4 address** after it launches

### 2. Fix `.pem` file permissions (Windows)

Windows doesn't restrict file permissions by default, and SSH will refuse a key that's too "open." If you're on Windows and get `Permission denied (publickey)` when connecting:

```powershell
icacls C:\path\to\your-key.pem /inheritance:r
icacls C:\path\to\your-key.pem /grant:r "$($env:USERNAME):(R)"
```

### 3. Connect and confirm access

```bash
ssh -i /path/to/your-key.pem ec2-user@<ec2-public-ip>
```

(Amazon Linux uses `ec2-user` as the default username — not `ubuntu`.) Type `exit` once confirmed.

### 4. Copy the deploy folder and run setup

```bash
scp -i /path/to/your-key.pem -r deploy ec2-user@<ec2-public-ip>:/tmp/
ssh -i /path/to/your-key.pem ec2-user@<ec2-public-ip>
```

Once connected:
```bash
cd /tmp/deploy
sed -i 's/\r$//' setup-ec2-al2023.sh   # strip Windows line endings if the script was edited on Windows
chmod +x setup-ec2-al2023.sh
sudo bash setup-ec2-al2023.sh
```

This installs nginx via `dnf`, configures it to serve the app, and starts the service.

### 5. Build locally and push your files

From your **local machine** (not the EC2 instance):

```bash
npm run build

ssh -i /path/to/your-key.pem ec2-user@<ec2-public-ip> "mkdir -p /tmp/frontend-deploy"
scp -i /path/to/your-key.pem -r dist/* ec2-user@<ec2-public-ip>:/tmp/frontend-deploy/
ssh -i /path/to/your-key.pem ec2-user@<ec2-public-ip> "sudo rm -rf /var/www/healthcare-frontend/* && sudo cp -r /tmp/frontend-deploy/* /var/www/healthcare-frontend/ && sudo chown -R nginx:nginx /var/www/healthcare-frontend"
```

Repeat this step any time you make changes and want to redeploy.

### 6. Visit your site

```
http://<ec2-public-ip>
```

### 7. (Recommended) Add a domain + HTTPS

Certbot's free TLS certificates require a real domain name — they don't work against a bare IP address. Once you have a domain pointed at the instance:

```bash
sudo dnf install -y certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

### If deploying to Ubuntu instead of Amazon Linux

Use `deploy/setup-ec2.sh` (the Ubuntu/`apt-get` version) instead of `setup-ec2-al2023.sh`, connect as `ubuntu@<ip>` instead of `ec2-user@<ip>`, and use `www-data` instead of `nginx` as the file-ownership user in the final `chown` step.

---

## Project structure

```
.
├── src/
│   ├── App.tsx                     # Main app: chat state, layout
│   ├── App.css                     # All component styling (design tokens as CSS vars)
│   ├── api.ts                      # Fetch wrapper for the backend API
│   ├── types.ts                    # TypeScript types matching the backend's response shapes
│   └── components/
│       ├── DisclaimerBanner.tsx    # Persistent safety disclaimer
│       ├── MessageBubble.tsx       # Chat message + source citations
│       ├── InputBar.tsx            # Question input + send button
│       └── StatusPanel.tsx         # Sidebar: connection status, budget, capabilities
├── deploy/
│   ├── nginx.conf                  # nginx site config for the built SPA
│   ├── setup-ec2.sh                # One-time server setup — Ubuntu/Debian (apt-get)
│   ├── setup-ec2-al2023.sh         # One-time server setup — Amazon Linux 2023 (dnf)
│   └── push-to-ec2.sh              # Build + deploy helper script (bash; Windows users may prefer the manual scp/ssh commands above)
├── .env.example
└── package.json
```

---

## Troubleshooting

Issues actually hit while setting this up, and their fixes:

| Symptom | Cause | Fix |
|---|---|---|
| `SyntaxError: ... does not provide an export named 'styleText'` on `npm run dev` | Node.js too old (< 20.19) for Vite 8 | Upgrade Node.js to 22.x LTS |
| `npm error Class extends value undefined is not a constructor` (even on `npm cache clean`) | Leftover files from a previous Node version (especially if using nvm-windows alongside a standalone Node installer) | Fully uninstall Node, delete `%APPDATA%\npm` and npm cache folders, reinstall cleanly, restart |
| `ssh`: `Permission denied (publickey)` | Wrong username for the AMI (Amazon Linux uses `ec2-user`, not `ubuntu`), or Windows `.pem` file permissions too open | Confirm AMI type first (`aws ec2 describe-images`); fix permissions with `icacls` |
| `scp`/setup script: `: invalid option name` / `line 3: set: pipefail` | Windows line endings (CRLF) in a `.sh` file edited via Notepad | `sed -i 's/\r$//' scriptname.sh` on the Linux side before running it |
| `git status` always shows "nothing to commit," even after `git add .` | A stray bare `*` line in `.gitignore` ignoring everything in the repo | Remove that line; re-run `git add .` |
| Frontend loads but shows source previews with garbled characters like `â€"` | Source `.md` documents saved with non-UTF-8 encoding (common with Windows Notepad) | Re-save documents as UTF-8 and re-ingest on the backend |

---

## Known limitations

- **No conversation persistence across page reloads.** Chat history lives only in React state — refreshing the page starts a new conversation. This matches the backend's current behavior (no session-based history yet either).
- **No authentication.** Anyone with the URL can use the chatbot, same as the backend's Function URL. Fine for a public-facing facility FAQ bot; add auth if that's ever a requirement.
- **HTTP by default on EC2.** Follow the HTTPS step above before pointing this at real traffic — browsers increasingly warn on or block mixed-content/non-HTTPS sites.
- **`push-to-ec2.sh` is a bash script.** Works natively via WSL, Git Bash, or macOS/Linux. On plain Windows PowerShell, use the manual `scp`/`ssh` commands shown in the deployment steps instead.

---

## Related

- Backend: [healthcare-rag-chatbot](https://github.com/hsk9988660/healthcare-rag-chatbot) — the RAG pipeline, Lambda deployment, and Terraform infrastructure this frontend talks to.