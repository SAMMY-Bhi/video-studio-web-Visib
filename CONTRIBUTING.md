# Contributing

Thanks for helping improve ScriptCut Studio Pro.

## Before you start

- Use Node.js 22 (Node.js 20.9+ is the minimum supported by the app).
- Read the README and relevant deployment/security notes.
- Open an issue before large architectural changes so the proposed direction can be discussed.

## Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

For the render worker, install FFmpeg and run:

```bash
cd worker
RENDER_WORKER_TOKEN="local-development-secret" npm start
```

## Quality checks

```bash
node --check worker/server.mjs
npm run typecheck
npm run lint
npm test
npm run build
```

## Pull requests

- Keep changes focused and explain the user-visible impact.
- Add or update tests for changed behavior.
- Update README/docs and `.env.example` when configuration changes.
- Never commit `.env` files, API keys, tokens, media downloads, build output, or user project data.
- Include screenshots for meaningful UI changes where practical.
- State known limitations and manual verification steps.
- Ensure the CI workflow passes before requesting review.

## Commit messages

Use short, imperative messages, for example: `Add render worker health endpoint`.
