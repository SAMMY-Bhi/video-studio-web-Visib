# ScriptCut Studio Pro

A dark cinematic script-to-video workspace built with Next.js, React and TypeScript. Paste narration, create scene cards, match stock footage, preview clips and export an editable project JSON.

## Architecture

```mermaid
flowchart TD
 A[Script input] --> B[Chunker and keywords]
 B --> C[Scene model]
 C --> D[Media provider adapters]
 D --> E[Relevance scorer and dedupe]
 E --> F[Timeline and preview]
 F --> G[Project JSON]
 F --> H[FFmpeg filter graph]
 H --> I[Isolated render worker]
```

## Setup

Node.js 20.9+ (22 recommended). Run `npm install`, copy `.env.example` to `.env.local`, then `npm run dev` and open http://localhost:3000. Without provider keys the UI uses demo footage. Keep provider credentials server-side.

## Environment

| Variable | Purpose |
|---|---|
| PEXELS_API_KEY | Optional Pexels video search |
| PIXABAY_API_KEY | Optional Pixabay video search |
| MEDIA_REQUEST_TIMEOUT_MS | Provider timeout configuration |
| MEDIA_CACHE_TTL_SECONDS | Deployment cache policy |
| FFMPEG_PATH | FFmpeg executable in worker |
| RENDER_WORKER_URL / RENDER_WORKER_TOKEN | Authenticated render worker |
| NEXT_PUBLIC_APP_URL | Public app origin |

## Core modules

- `src/lib/chunker.ts`: punctuation-aware multilingual chunking and keyword extraction.
- `src/lib/mediaProviders.ts`: Pexels/Pixabay adapters, demo fallback, relevance scoring and URL dedupe.
- `src/lib/batchFetcher.ts`: bounded parallel batch requests and retry/backoff.
- `src/lib/ffmpegBuilder.ts`: deterministic filter graph and H.264 argument builder.
- `src/lib/types.ts`: Zod schemas and inferred shared types.

## Current scope

The UI includes script editing, scene selection, aspect ratio switching, footage matching, video preview and JSON project export. Advanced trimming, keyframe authoring, destructive timeline editing, background render polling and downloadable MP4 output are not complete in this first implementation and are not presented as available controls.

## Rendering and deployment

The FFmpeg builder is a server-side building block, not an arbitrary-command endpoint. Production MP4 rendering requires an isolated worker with authenticated job submission, durable storage and progress events. Deploy the Next.js app to a Node-compatible host, configure API keys as server secrets and deploy the FFmpeg worker separately. Verify stock media licensing before publishing.
