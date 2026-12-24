# Deployment guide

## Local development

1. Install Node.js 22.
2. Copy `.env.example` to `.env.local`.
3. Set a unique `AUTH_SECRET` containing at least 32 random bytes.
4. Run `npm install` and `npm run dev`.
5. For local FFmpeg rendering, start the worker separately; see [worker/README.md](../worker/README.md).

## Docker Compose

1. Install Docker Engine and Docker Compose.
2. Copy `.env.example` to `.env`.
3. Replace every example secret: `AUTH_SECRET`, `RENDER_WORKER_TOKEN`, `POSTGRES_PASSWORD`, `REDIS_PASSWORD`, `S3_ACCESS_KEY_ID`, and `S3_SECRET_ACCESS_KEY`.
4. Keep `DATABASE_URL` and `REDIS_URL` blank to have Compose derive matching connection URLs from the passwords above. If you set either URL explicitly, ensure its password matches the corresponding service password.
5. Optionally set Pexels and Pixabay API keys as server-side secrets.
6. Run `docker compose config` and inspect the resolved configuration locally. Do not publish its output because it may contain credentials.
7. Run `docker compose up --build -d`.
8. Confirm all services are healthy with `docker compose ps`.
9. Open the web app on port 3000 and register an account.

The worker, PostgreSQL, and Redis are not published to the host. Silo provides the S3-compatible object API on the private Compose network; its local administration console is exposed on port 9001. Restrict that port to trusted local administrators and do not expose it publicly.

## Production checklist

- Serve the web application over HTTPS behind a reverse proxy.
- Use unique high-entropy secrets for authentication, the render worker, PostgreSQL, Redis, and object storage. Store them in the hosting provider's secret manager and rotate them periodically.
- Set provider API keys only as server environment secrets.
- Configure persistent encrypted volumes or managed services, tested backups, and a documented restore procedure.
- PostgreSQL persists accounts, projects, and resource ownership when `DATABASE_URL` is configured. Do not use the JSON fallback for multi-instance production.
- Redis + BullMQ persist render jobs and retry state across worker restarts. S3-compatible object storage persists uploaded audio and rendered MP4 objects.
- Configure object retention and deletion policies for audio and rendered outputs.
- Keep the render worker, database, Redis, and object-storage administration interfaces on private networks.
- Configure shared/distributed login rate limiting before running multiple web instances; the current login limiter is process-local.
- Email verification, password reset/recovery, MFA, account deletion, and external identity providers are not implemented. Plan appropriate account-support flows before a public multi-user launch.
- Existing pre-auth JSON projects have no owner. Back them up and run an explicit, reviewed migration before enabling accounts on an existing installation.
- Review [Security notes](SECURITY.md) before any public deployment.
- Review stock footage licenses and attribution requirements.
- Monitor CPU, memory, disk usage, render failures, and queue depth.
- Enable GitHub rulesets, Dependabot alerts, secret scanning, and CodeQL. Ruleset recommendations are documented in [GITHUB_RULES.md](GITHUB_RULES.md).

## Health checks

- Web app: `GET /api/health`.
- Render worker: `GET /health` (internal network).

The worker health endpoint is intentionally unauthenticated for container health checks and reveals only service liveness.

## Data persistence and recovery

- PostgreSQL stores account, project, and resource-ownership metadata when configured.
- Redis stores BullMQ render jobs and queue state.
- S3-compatible object storage stores uploaded soundtrack assets and rendered MP4 files.
- Named Docker volumes persist local Compose data. Back up PostgreSQL, Redis, and object data consistently and test restoring them before relying on the deployment.
- The JSON store is a single-host development fallback, not a replacement for PostgreSQL in a multi-instance deployment.
