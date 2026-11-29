# Deployment and operations

## Where things run

| Piece    | Where                                                        | Notes                                                                                                                                        |
| -------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Site     | Vercel (Hobby), project `[[name]]`, root directory `client`  | Rewrites `/api/*` to the API so the cookie is first-party                                                                                    |
| API      | Render free web service `api-monitor-api`, Singapore         | Sleeps after 15 idle minutes unless the watcher pings it. **One instance only**: it runs the scheduler, the dispatcher and the retention job |
| Database | Supabase Free project `[[name]]`                             | Reached through the **session pooler** string. No managed backups: see Backups below. Pauses after about a week of inactivity                |
| Email    | Brevo over SMTP, port 2525                                   | Render blocks ports 25, 465 and 587 on free services. Sender address verified in Brevo                                                       |
| Watcher  | UptimeRobot, 5-minute check of `https://[[site]]/api/health` | Keeps the free API awake **and** sees a full outage from outside. Without it, checking stops                                                 |

Everything infrastructure-shaped is in `render.yaml` and `client/vercel.json`.

## Environment

| Variable                                                    | Set in                  | Purpose                                                                     |
| ----------------------------------------------------------- | ----------------------- | --------------------------------------------------------------------------- |
| `NODE_ENV=production`                                       | `render.yaml`           | Turns on `Secure` cookies and the production safety checks                  |
| `DATABASE_URL`                                              | Render dashboard        | Supabase session pooler string (port 5432, user `postgres.<ref>`)           |
| `JWT_SECRET`, `ENCRYPTION_KEY`                              | Render (generated once) | Sessions; encryption of stored headers and bodies. **Back up the key.**     |
| `CLIENT_URL`                                                | Render dashboard        | Exactly the site's address, no trailing slash: the only allowed CORS origin |
| `TRUST_PROXY_HOPS=2`                                        | `render.yaml`           | Visitor to Vercel to Render. Measured in Phase 10c.2                        |
| `ALLOW_PRIVATE_TARGETS=false`                               | `render.yaml`           | The server refuses to boot if true in production                            |
| `ENABLE_SCHEDULER`, `ENABLE_DISPATCHER`, `ENABLE_RETENTION` | `render.yaml`           | `true` on exactly one process                                               |
| `REGISTER_LIMIT_PER_HOUR=5`, `MAX_USERS=200`                | `render.yaml`           | Sign-up brakes                                                              |
| `SMTP_*`, `MAIL_FROM`                                       | Render dashboard        | Alert email through Brevo, `SMTP_PORT=2525`                                 |

## Shipping a change

1. Branch, change, pull request. CI must be green (format, types, tests with coverage, the production build, client lint, types, tests and build).
2. Merge to `main`. Render waits for the checks, builds, starts the new version (which runs `prisma migrate deploy` first), health-checks `/api/health`, then switches traffic. Vercel builds the site.
3. Run `node tools/checkpoint10.mjs https://[[site]] https://[[api]]` (about ten seconds, creates and deletes one account).

**Migrations must be backward compatible**: the previous version of the code has to keep working against the new schema, because a rollback does not undo a migration. Add columns as optional first and remove them in a later release.

## Rolling back

- API: Render, service, Events, pick an earlier deploy, Rollback.
- Site: Vercel, Deployments, an earlier one, Promote to Production.

## Backups and recovery

- Supabase Free has **no managed backups**. A GitHub Actions workflow (`.github/workflows/backup.yml`) dumps the database every night, encrypts it with `BACKUP_PASSPHRASE` and keeps it as an artifact for 7 days. Check that it ran this week.
- A dump was restored into a scratch database on [[date]]; the commands are in the Phase 10 chapter, 10b.7. Plain dumps are never committed or uploaded.
- **A restored database is unreadable without the original `ENCRYPTION_KEY`** (it is in the password manager).

## Secrets

Kept in the password manager, never in git: `JWT_SECRET`, `ENCRYPTION_KEY`, `BACKUP_PASSPHRASE`, the Supabase database password and pooler URL, the Brevo SMTP key, and the logins of Render, Supabase, Vercel, GitHub, Brevo and UptimeRobot (two-factor on all). Changing `JWT_SECRET` signs everyone out. Do not change `ENCRYPTION_KEY` without re-encrypting stored data.

## When something is wrong

| Symptom                              | First look                                                     | Usual cause                                                                                                                               |
| ------------------------------------ | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| UptimeRobot alerts                   | Render service page and logs                                   | A deploy in progress, the service restarting, or **all free services suspended** (the 750 instance hours are shared across the workspace) |
| First page load takes about a minute | Render logs for a boot                                         | The service was asleep: the watcher stopped or paused. Check UptimeRobot                                                                  |
| Everything fails after a quiet week  | Supabase dashboard                                             | The project was paused for inactivity. Restore it from the dashboard; the scheduler normally prevents this                                |
| Monitors stop being checked          | Render logs for scheduler lines; `uptimeSec` in `/api/health`  | The process restarted or crashed; a second scheduler instance is not the cause (it is safe) but check there is only one                   |
| No alert emails                      | Monitor's notification history; Render logs for the send error | Brevo key revoked, sender not verified, daily sending limit reached, or the port is not 2525                                              |
| "Too many requests" for everybody    | `TRUST_PROXY_HOPS` and the logged `x-forwarded-for`            | Proxy count wrong, so all visitors share one limit                                                                                        |
| Sign-ups fail with 403               | `MAX_USERS`                                                    | The cap was reached                                                                                                                       |
| Site loads but every API call fails  | `CLIENT_URL`, the `vercel.json` rewrite host                   | Address mismatch or typo                                                                                                                  |

## Cost and pausing

$0 a month on free tiers. To stop using the instance hours, suspend the Render service and pause the Supabase project; your code, video and screenshots stay. Resume both and wait a minute or two before showing it. When it is time to pay, see the last section of the Phase 10 chapter.
