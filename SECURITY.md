# Security Policy

## Supported versions

Security fixes are applied to the current default branch. Older snapshots may not receive fixes.

## Reporting a vulnerability

Please do not open a public issue for an exploitable vulnerability. Use GitHub's private vulnerability reporting feature for this repository if it is enabled. If private reporting is unavailable, contact the repository owner privately through their GitHub profile and include reproduction steps, impact, and affected commit. Do not include real secrets or personal data in a report.

## Deployment security notes

- Keep Pexels, Pixabay, and render-worker credentials on the server; never prefix secrets with `NEXT_PUBLIC_`.
- Use HTTPS in production and keep the FFmpeg worker on a private network.
- Set a long, random `RENDER_WORKER_TOKEN` and rotate it if exposed.
- Restrict access to project storage and rendered files; configure backups and retention.
- Review third-party media licensing before publishing exports.
- Do not deploy the JSON file project store or in-memory render queue as a multi-instance service without replacing them with durable database and queue infrastructure.
