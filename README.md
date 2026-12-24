# ScriptCut Studio Pro

A dark, desktop-first script-to-video editing workspace built with Next.js 15, React 19 and TypeScript. Paste narration, generate scene cards, find stock footage, preview clips, tune each scene's duration and visual look, add a soundtrack, save projects and submit MP4 render jobs to a separate FFmpeg worker.

## Run the web application

Requirements: Node.js 20.9+ (22 recommended).

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set a unique `AUTH_SECRET` of at least 32 random bytes in `.env.local`, then open http://localhost:3000 and create an account.

## Environment

| Variable | Purpose |
|---|---|
| AUTH_SECRET | Required 32+ byte secret for signed sessions |
| USERS_DIR | Optional local account store path when PostgreSQL is disabled |
| DATABASE_URL | PostgreSQL connection string; enables durable accounts, projects and resource ownership |
| DATABASE_SSL | Set true when the managed PostgreSQL provider requires TLS |
| DB_POOL_MAX | Maximum PostgreSQL connection pool size |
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

## Implemented editor features

- Script composer, reading-speed control and Unicode-aware scene chunking.
- Editable scene narration and visual queries; scene reorder and removal.
- Per-scene duration, visual grade (original, cinematic, noir, warm, cool, vibrant, vignette, film grain) and cut/fade transition controls.
- 16:9, 9:16 and 1:1 project formats.
- Pexels/Pixabay server-side stock search and batch keyword fetching.
- Video preview, storyboard timeline, functional scene split/delete/duplicate controls and drag-and-drop scene reordering, audio/caption/effect lanes.
- Upload an MP3, WAV, M4A, AAC or OGG soundtrack (up to 100 MB); the render worker mixes it under the video.
- Scene narration is burned into the rendered video as captions.
- Account registration/sign-in/sign-out with scrypt password hashing and signed HttpOnly sessions.
- Per-account project, audio resource, and render job ownership checks on private APIs.
- Project create/list/update/load/delete APIs and JSON project download.
- Authenticated render submission/status proxy and MP4 download.

## API

- `POST /api/media/batch`: validated batch media search.
- `POST /api/audio`: upload soundtrack to the render worker.
- `GET /api/projects`: list saved projects.
- `POST /api/projects`: create a project.
- `PUT /api/projects`: update a project (include its id).
- `GET /api/projects/:id`: load a project.
- `DELETE /api/projects/:id`: delete a project.
- `POST /api/render`: submit a render job.
- `GET /api/render/:jobId`: query render status.
- `GET /api/render/:jobId/download`: download the completed MP4.

## Start the FFmpeg worker

The worker is a separate Node service and requires FFmpeg installed on its host.

```bash
cd worker
RENDER_WORKER_TOKEN="replace-with-a-long-random-secret" FFMPEG_PATH="ffmpeg" npm start
```

Configure the web app with the same `RENDER_WORKER_TOKEN` and `RENDER_WORKER_URL=http://your-private-worker:8787`. Keep the worker on a private network. The worker downloads HTTPS stock clips only from Pexels/Pixabay video hosts, normalizes them to the selected aspect ratio, burns scene narration captions, applies the selected basic visual grade and cut/fade-in/out treatment, optionally mixes the uploaded soundtrack, and encodes H.264/AAC MP4.

## Known limitations before production

- The worker uses the first selected stock clip for each scene. It currently skips scenes without assigned footage.
- Scene text is burned as a single static caption per scene; animated subtitles, word-level karaoke and caption layout editing are not implemented.
- Transition support is currently hard cut or short fade-in/fade-out; advanced crossfades, motion transitions, keyframes, overlays and color grading controls remain future work.
- The uploaded soundtrack is mixed as one music/voiceover bed; multi-track audio editing, fades, ducking and waveform trimming are not implemented.
- Render jobs are persisted in Redis through BullMQ and outputs/audio are copied to S3-compatible object storage when configured. PostgreSQL persists account/project/resource ownership metadata.
- PostgreSQL is used for account, project and resource ownership persistence when DATABASE_URL is configured. Local JSON remains as a backwards-compatible development fallback.
- Redis and MinIO are included in Docker Compose as durable queue and S3-compatible storage infrastructure; render queue and object-storage runtime integration must be completed before relying on them for production.
- Email verification, password reset/recovery, MFA and external identity providers are not implemented. The login limiter is in-memory and not distributed.
- Render job metadata remains in worker memory and resets on worker restart; durable queue/job storage and object storage are still required for production.
- Existing pre-auth project files have no owner and need an explicit, backed-up migration before they can be used by accounts.
- Review [Security notes](docs/SECURITY.md) before any public deployment.
- Never expose provider API keys or the render-worker token to browser code.

## Quality checks

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

CI runs these checks on pushes and pull requests. Review the workflow result for the target commit before considering a deployment verified.


## Docker deployment

Requirements: Docker Engine and the Docker Compose plugin.

```bash
cp .env.example .env
# Edit .env and set unique AUTH_SECRET (32+ random bytes) and RENDER_WORKER_TOKEN values.
docker compose up --build -d
docker compose ps
```

Open http://localhost:3000. The web application is published on port 3000; the FFmpeg worker and PostgreSQL/Redis services stay on the private Compose network. PostgreSQL, Redis, MinIO objects, project fallback data and render output use named Docker volumes. The MinIO console is published on port 9001 for local administration only. To inspect service logs, run `docker compose logs -f app worker`. To stop services, run `docker compose down`; use `docker compose down -v` only when you intentionally want to delete the persisted project and render volumes.

The worker container installs FFmpeg. For a manual non-Docker worker setup, install FFmpeg on the host and follow `worker/README.md`.

## Repository standards

- Node.js version is declared in `.nvmrc` and `package.json`.
- `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, and `SUPPORT.md` define project contribution and reporting practices.
- GitHub issue forms and a pull request template are provided under `.github/`.
- Dependabot checks npm dependencies and GitHub Actions weekly.
- CodeQL performs scheduled JavaScript/TypeScript security analysis.
- Recommended branch protection and ruleset settings are documented in `docs/GITHUB_RULES.md`. These settings must still be activated by a repository administrator in GitHub Settings.
- The combined local quality command is `npm run check`.

