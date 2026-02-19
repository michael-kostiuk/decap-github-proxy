# Decap CMS GitHub OAuth Proxy

Minimal GitHub OAuth proxy for Decap CMS.

This service handles the OAuth handshake and returns a GitHub token to Decap CMS via `postMessage`.

## Why this exists

Decap CMS GitHub auth cannot safely use a GitHub OAuth client secret directly in the browser.  
This proxy keeps the secret on the server side and exchanges auth codes for access tokens.

## Features

- `GET /auth` redirects users to GitHub OAuth authorization
- `GET /callback` exchanges code for token and sends success/error back to Decap CMS
- `GET /health` basic health check for uptime probes
- Small Node.js + Express app, easy to run in Docker

## Prerequisites

- Node.js 20+ (or Docker)
- A GitHub OAuth App
- A Decap CMS site configured with GitHub backend

## 1) Create a GitHub OAuth App

1. Open: <https://github.com/settings/developers>
2. Click **New OAuth App**
3. Fill:
   - `Application name`: any public name (example: `My Site CMS Auth`)
   - `Homepage URL`: your public website URL
   - `Authorization callback URL`: `https://<your-oauth-domain>/callback`
4. Save, then copy:
   - `Client ID`
   - `Client Secret`

Local development callback example:

- `http://localhost:3001/callback`

## 2) Configure environment variables

Copy and edit the example file:

```bash
cp .env.example .env
```

Set values:

```env
GITHUB_CLIENT_ID=YOUR_GITHUB_CLIENT_ID
GITHUB_CLIENT_SECRET=YOUR_GITHUB_CLIENT_SECRET
PORT=3001
```

## 3) Run locally

```bash
npm install
npm start
```

Health check:

```bash
curl http://localhost:3001/health
```

Expected response:

```json
{"status":"ok"}
```

## 4) Configure Decap CMS

In your Decap config (`admin/config.yml`), use your OAuth proxy:

```yaml
backend:
  name: github
  repo: your-org/your-repo
  branch: main
  base_url: https://<your-oauth-domain>
  auth_endpoint: /auth
```

Local development example:

```yaml
backend:
  name: github
  repo: your-org/your-repo
  branch: main
  base_url: http://localhost:3001
  auth_endpoint: /auth
```

## 5) Run with Docker

### Docker Compose

```bash
docker compose up -d --build
```

### Docker (single container)

```bash
docker build -t decap-oauth-proxy .
docker run -d \
  -p 3001:3001 \
  -e GITHUB_CLIENT_ID=YOUR_GITHUB_CLIENT_ID \
  -e GITHUB_CLIENT_SECRET=YOUR_GITHUB_CLIENT_SECRET \
  --name decap-oauth-proxy \
  decap-oauth-proxy
```

## Endpoints

- `GET /auth`: starts OAuth flow by redirecting to GitHub
- `GET /callback`: receives GitHub redirect and posts result to opener window
- `GET /health`: returns `{ "status": "ok" }`

## OAuth flow summary

1. Decap opens `<base_url>/auth`
2. User signs in on GitHub and approves app access
3. GitHub redirects to `<base_url>/callback?code=...`
4. Proxy exchanges code for token
5. Proxy sends `authorization:github:success:...` (or error) back to Decap via `postMessage`

## Production notes

- Use HTTPS in production
- Keep `GITHUB_CLIENT_SECRET` only in server env, never in frontend code
- Restrict who can access your CMS admin UI
- Monitor `GET /health` with your hosting provider probes

## Troubleshooting

### `Missing authorization code`

- Check your GitHub OAuth callback URL exactly matches `/callback`
- Confirm Decap `base_url` points to the same OAuth proxy domain

### `Authentication failed`

- Verify `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`
- Ensure OAuth app is not suspended and callback URL is correct

### Popup opens but login does not complete

- Check browser popup blockers
- Confirm your Decap admin page and OAuth proxy are reachable over HTTPS

## License

MIT (see `LICENSE`).

---

## Community

- [ProstoPro](https://prostopro.com.ua)
