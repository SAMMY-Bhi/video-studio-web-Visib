# ScriptCut FFmpeg Worker

The worker is a separate Node.js HTTP service that downloads approved stock media, assembles scene clips with FFmpeg, burns scene text captions, optionally mixes one soundtrack, and exposes render job status and MP4 output.

## Run locally

Requirements: Node.js 20.9+ and FFmpeg installed and available on PATH.

```bash
cd worker
RENDER_WORKER_TOKEN="use-a-long-random-local-secret" FFMPEG_PATH="ffmpeg" npm start
```

The worker listens on port 8787 by default. `GET /health` is a public liveness endpoint. All other routes require `Authorization: Bearer <RENDER_WORKER_TOKEN>`.

## Endpoints

- `GET /health`: worker liveness.
- `POST /audio`: upload an MP3, WAV, M4A, AAC, or OGG soundtrack (100 MB maximum).
- `POST /jobs`: enqueue a render.
- `GET /jobs/:id`: inspect render status.
- `GET /outputs/:id/output.mp4`: download a completed render.

## Docker

From the repository root, use `docker compose up --build`. The Compose configuration keeps the worker on the internal network and persists rendered output in a named volume.

## Important operational limits

The queue and job metadata are held in memory. A worker restart loses in-flight jobs and their status. Use a durable queue, database, object storage, authentication for end users, and explicit retention policies before multi-user production deployment. Only HTTPS media URLs from the configured Pexels/Pixabay host allowlist are accepted.
