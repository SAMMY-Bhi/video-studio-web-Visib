# ScriptCut Studio Pro

A dark, desktop-first script-to-video editing workspace built with Next.js 15, React 19 and TypeScript. Paste narration, generate scene cards, find footage, preview clips, arrange a storyboard timeline, save projects and submit MP4 render jobs to a separate FFmpeg worker.

## Run the web application

Requirements: Node.js 20.9+ (22 recommended).

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

## Environment

| Variable | Purpose |
|---|---|
| PEXELS_API_KEY | Optional server-side Pexels video search key |
| PIXABAY_API_KEY | Optional server-side Pixabay video search key |
| MEDIA_REQUEST_TIMEOUT_MS | Provider request timeout |
| MEDIA_CACHE_TTL_SECONDS | Provider cache policy |
| RENDER_WORKER_URL | Private URL of the FFmpeg worker |
| RENDER_WORKER_TOKEN | Shared bearer token; keep server-side |
| FFMPEG_PATH | FFmpeg binary path in worker |
| RENDER_OUTPUT_DIR | Worker output directory |
| NEXT_PUBLIC_APP_URL | Public web app origin |

Without provider keys the media adapter returns demo fallback results. Verify each provider's license and terms before publishing footage.

## Features

- Script composer, reading-speed control and Unicode-aware scene chunking.
- Editable scene copy and visual queries; scene reorder and removal.
- 16:9, 9:16 and 1:1 project formats.
- Pexels/Pixabay server-side stock search and batch keyword fetching.
- Video preview, storyboard timeline, audio/caption/effect lanes and editor controls.
- Project create/list/update/load/delete API routes.
- JSON project download.
- Authenticated render API proxy and a separate FFmpeg worker with queued jobs and MP4 output.

## API

- `POST /api/media/batch`: validated batch media search.
- `GET /api/projects`: list saved projects.
- `POST /api/projects`: create a project.
- `PUT /api/projects`: update a project (include its id).
- `GET /api/projects/:id`: load a project.
- `DELETE /api/projects/:id`: delete a project.
- `POST /api/render`: submit a render job.
- `GET /api/render/:jobId`: query render status.

## Start the FFmpeg worker

The worker is a separate Node service and requires FFmpeg installed on its host.

```bash
cd worker
RENDER_WORKER_TOKEN="replace-with-a-long-random-secret" FFMPEG_PATH="ffmpeg" npm start
```

Configure the web app with the same `RENDER_WORKER_TOKEN` and `RENDER_WORKER_URL=http://your-private-worker:8787`. Keep the worker on a private network. The worker downloads HTTPS media only from Pexels/Pixabay video hosts, normalizes assigned clips to the selected aspect ratio, concatenates them and encodes H.264 MP4.

**Current render scope:** first assigned footage clip per scene, video-only output. Captions, voiceover/music mixing, keyframed effects and transition rendering are not yet part of the worker pipeline. The queue and job metadata are in memory and reset when the worker restarts. Use a durable queue and object storage for multi-instance production deployments.

## Project storage and deployment

The JSON project store writes to `data/projects`. This is suitable for local development or a single persistent Node host, not shared serverless deployments. Replace it with PostgreSQL/object storage before scaling to multiple instances. Never expose provider API keys or the render-worker token to browser code.

## Quality checks

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

CI runs these checks on pushes and pull requests. Review the workflow result for the target commit before considering a deployment verified.
