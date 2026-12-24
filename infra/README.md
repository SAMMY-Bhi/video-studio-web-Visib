# Durable services

The production-oriented Compose profile provides PostgreSQL, Redis and MinIO (S3-compatible object storage). Configure unique credentials in `.env`; never commit secrets.

- PostgreSQL stores accounts, projects and resource ownership when `DATABASE_URL` is configured.
- Redis is reserved for the BullMQ render queue integration.
- MinIO provides an S3-compatible local object-storage endpoint for development and integration testing.
- Named volumes persist all three services across container restarts.

The existing local JSON stores remain available when `DATABASE_URL` is omitted, for backwards-compatible single-host development. They are not suitable for multi-instance deployments. Existing unowned JSON projects are deliberately not auto-assigned to an account.
