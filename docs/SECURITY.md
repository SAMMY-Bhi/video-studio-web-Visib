# Security and deployment notes

## Accounts and private projects

- The app requires an account before exposing the studio. Accounts use scrypt password hashes and signed, HTTP-only session cookies.
- Set `AUTH_SECRET` to a cryptographically random secret of at least 32 bytes before starting the app. Never commit the real value.
- Account records are stored under `USERS_DIR` (default `data/users`); projects and resource ownership metadata are stored under `PROJECTS_DIR` (default `data/projects`). Keep these directories on persistent, access-controlled storage and back them up.
- Project list/read/update/delete, render status/download, audio upload, and stock-media search APIs require a valid session. Project, audio, and render resources are scoped to their owning account.
- Mutating browser API calls enforce same-origin requests. Passwords are hashed with scrypt; session cookies are HttpOnly and Secure in production.
- The current login attempt limiter and JSON account/resource stores are single-process/single-host safeguards. They are not distributed controls and are not suitable for horizontal scaling or a multi-instance serverless deployment.
- Email verification, password reset/recovery, account deletion, MFA, and external identity providers are not implemented. Do not treat this as a complete enterprise identity system.
- Existing project JSON files created before owner scoping have no owner and will not appear in any new account. Back them up and migrate them explicitly before enabling accounts on an existing installation.

## Production requirements still outstanding

Before public multi-user launch, migrate account/project/resource metadata to a transactional database, use shared rate limiting, add email verification and recovery, configure backups and monitoring, and validate deployment secrets and HTTPS. Render queue/job metadata is currently in worker memory; restart-safe distributed job storage is still required.
