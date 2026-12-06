# Upgrading Ledgerly to 3.0

Ledgerly 3.0 was released on Dec 3, 2026. This guide is written for teams that run Ledgerly on their own servers with Docker Compose. It is important to note that the upgrade cannot be rolled back once the database migration has finished.

## Before you start

You must be running Ledgerly 2.8 or later. Instances on 2.7 or earlier should be upgraded to 2.8 first, following https://docs.ledgerly.example/upgrade/2.8.

Each container now needs at least 1.5 GB of RAM. We recommend 2 GB for teams with more than 50 users.

You may want to announce a maintenance window, because the migration usually takes 10 to 20 minutes for a database of about 30 GB.

## Steps

1. Stop the app container: `docker compose stop app`.
2. Run the migration: `docker compose run --rm app ledgerly migrate`.
3. Note: take a backup with `ledgerly backup create` before step 2. The migration rewrites the `invoices` table.
4. Start the new version:

```bash
docker compose pull app
docker compose up -d app
```

5. Open **Settings > System** and click "Check health". All checks should be green.

## Known issues

Reports created before 2.5 might show wrong totals after the upgrade. We believe this is caused by an old rounding rule, and a fix is planned for 3.0.1. If you rely on these reports, you should not upgrade until 3.0.1 is out.
