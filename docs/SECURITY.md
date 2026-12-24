# Security and deployment notes

## Accounts and private projects

- The app requires an account before exposing the studio. Accounts use scrypt password hashes and signed, HTTP-only session cookies.
- Set `AUTH_SECRET` to a cryptographically random secret of at least 32 bytes before starting the app. Never commit the real value.
- PostgreSQL stores accounts, projects, and resource-ownership metadata when `DATABASE_URL` is configured. The JSON store is retained only as a local single-host development fallback.
- Project list/read/update/delete, render status/download, audio upload, and stock-media search APIs require a valid session. Project, audio, and render resources are scoped to their owning account.
- Mutating browser API calls enforce same-origin requests. Passwords are hashed with scrypt; session cookies are HttpOnly and Secure in production.
- The login attempt limiter remains process-local. Configure shared/distributed rate limiting before running multiple web instances.
- Email verification, password reset/recovery, account deletion, MFA, and external identity providers are not implemented. Do not treat this as a complete enterprise identity system.
- Existing project JSON files created before owner scoping have no owner and will not appear in any new account. Back them up and migrate them explicitly before enabling accounts on an existing installation.

## Render pipeline and stored media

- Render jobs are queued through BullMQ backed by Redis, with retry and retained job state across worker restarts.
- Uploaded soundtrack assets and rendered MP4 outputs are stored in S3-compatible object storage when configured. Keep object storage private and apply retention/deletion policies.
- The render worker is an internal service. Do not publish its port or expose its bearer token to browser code.
- CI's deterministic render fixture is disabled by default and requires both an explicit fixture flag and worker authentication. Keep it disabled in production.
- Protect PostgreSQL, Redis, object storage, and their administration interfaces with unique credentials and private networking.

## Production requirements still outstanding

Before public multi-user launch:

- Use HTTPS and a secret manager; replace every example credential.
- Configure automated encrypted backups and test a full restore for PostgreSQL, Redis, and object storage.
- Add shared login rate limiting, email verification, password recovery, account deletion, and MFA according to the intended user audience.
- Add operational monitoring, alerting, render queue limits, and resource quotas.
- Validate real stock-provider media, license/attribution handling, and real user-uploaded media in end-to-end tests.
- Explicitly migrate any legacy unowned project data after making a backup.

This repository's passing CI and synthetic Docker render smoke test validate the automated test path; they do not establish production readiness or prove every provider asset and workload.
