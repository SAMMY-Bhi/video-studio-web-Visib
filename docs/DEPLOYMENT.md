# Deployment guide

## Local development

1. Install Node.js 22.
2. Copy `.env.example` to `.env.local`.
3. Run `npm install` and `npm run dev`.
4. Start the FFmpeg worker separately; see [worker/README.md](../worker/README.md).

## Docker Compose

1. Install Docker Engine and Docker Compose.
2. Copy `.env.example` to `.env`.
3. Replace `RENDER_WORKER_TOKEN` with a long random value.
4. Optionally set Pexels and Pixabay API keys.
5. Run `docker compose up --build -d`.
6. Confirm `docker compose ps` reports both services healthy.
7. Open the web app on port 3000.

The worker is intentionally not published to the host. Keep it on a private network.

## Production checklist

- Serve the web application over HTTPS behind a reverse proxy.
- Use a unique high-entropy render-worker token and rotate it periodically.
- Set provider API keys only as server environment secrets.
- Configure persistent encrypted storage and backups.
- Set a unique PostgreSQL password and DATABASE_URL. PostgreSQL persists accounts, projects and resource ownership; do not use the JSON fallback for multi-instance production.
- Redis + BullMQ persist render jobs across worker restarts; MinIO provides the Compose S3-compatible bucket for audio and MP4 objects.
- Configure render output and soundtrack retention/deletion.
- Add user authentication and per-project authorization before exposing project APIs to the public internet; current project/render APIs are not end-user authenticated.\n- Use the atomic local JSON store only for a single persistent host; migrate to a transactional database before horizontal scaling.
- Review stock footage licenses and attribution requirements.
- Monitor CPU, memory, disk usage, render failures, and queue depth.
- Enable GitHub rulesets, Dependabot alerts, secret scanning, and CodeQL.

## Health checks

- Web app: `GET /api/health`.
- Render worker: `GET /health` (internal network).

The worker health endpoint is intentionally unauthenticated for container health checks and reveals only service liveness.

## Authentication configuration

Set a unique `AUTH_SECRET` with at least 32 random bytes and a strong `RENDER_WORKER_TOKEN` in the server-side `.env` file. Never commit either secret. Account data is stored under `USERS_DIR` (default `data/users`); project/resource metadata is stored under `PROJECTS_DIR` (default `data/projects`). Back up both persistent directories. PostgreSQL is used for accounts/projects/resource ownership when DATABASE_URL is configured. The in-memory login limiter remains single-process. Set a shared rate limiter before horizontal scaling. Render job state is held in Redis; audio and output files are stored in the configured S3 bucket. Email verification, account recovery, MFA and a durable shared render queue remain outstanding.
