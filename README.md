# API Monitor - (Real Data's yet to be filled, README acts as a guide)

![CI](https://github.com/logeshchandrasekar/api-monitor/actions/workflows/ci.yml/badge.svg)

**A developer-focused uptime monitor for APIs.** Add an endpoint, and API Monitor checks it on a schedule, records every response time and status code, opens an **incident** after three failed checks in a row, **emails you**, and closes the incident by itself when the API recovers.

**Live:** [[https://api-monitor-pro.vercel.app]] &nbsp;·&nbsp; **Demo video (2 min):** [[YouTube link]] &nbsp;·&nbsp; **Case study:** [docs/case-study.md](docs/case-study.md)

![Dashboard](docs/screenshots/dashboard.png)

| Monitor detail                                         | Incidents                                    |
| ------------------------------------------------------ | -------------------------------------------- |
| ![Monitor detail](docs/screenshots/monitor-detail.png) | ![Incidents](docs/screenshots/incidents.png) |

## What it does

- **Monitors** any public HTTP(S) endpoint: method, headers, body, expected status, timeout, response-time limit, tags
- **Checks on a schedule** (from every minute to every 24 hours, depending on plan) from a Postgres-backed scheduler
- **Detects outages with a state machine**: Pending, Healthy, Degraded, Down, with streak counters so one blip is not an outage
- **Opens and resolves incidents automatically** and shows their duration
- **Alerts by email** on down, slow and recovered, with a cooldown so a flapping API cannot flood your inbox
- **Analytics**: response-time series (average and p95), uptime percentage, 24-hour and 7-day (30-day on Pro) ranges
- **Secure by design**: see [Security](#security) below

## How a check becomes an alert

```mermaid
flowchart LR
  S[Scheduler tick<br/>every 15 s] -->|claim due monitors<br/>FOR UPDATE SKIP LOCKED| R[Check runner<br/>SSRF guard, 1 MB cap]
  R -->|result| E[State machine<br/>pure function]
  E -->|3rd failure| I[(Incident opened<br/>+ queued alert row<br/>one transaction)]
  I --> D[Dispatcher<br/>retries with backoff]
  D -->|SMTP| M[Your inbox]
  R --> C[(Check history)]
```

## Architecture

```mermaid
flowchart LR
  B[Browser] -->|HTTPS| V[Vercel<br/>React site]
  V -->|/api/* rewrite<br/>same-site cookie| A[Render free web service<br/>Express API<br/>scheduler + dispatcher]
  A --> P[(PostgreSQL on Supabase)]
  A -->|monitoring requests| T[Your APIs]
  A -->|SMTP| M[Email provider]
```

| Layer        | Technology                                                          | Why                                                                                           |
| ------------ | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Frontend     | React 19, Vite, TypeScript, Tailwind v4, TanStack Query, Recharts   | TanStack Query gives caching, retries and polling for every async call; one chart library     |
| API          | Node 22, Express 5, TypeScript, Zod                                 | Types end to end; Zod validates every request; the state machine is exhaustively type-checked |
| Database     | PostgreSQL, Prisma 7                                                | Generated, typed queries; `SKIP LOCKED` makes a queue and scheduler possible without Redis    |
| Auth         | JWT (jose) in an httpOnly, SameSite cookie, bcryptjs                | No token in browser storage; same-site via a rewrite                                          |
| Email        | Nodemailer over SMTP behind an `EmailService` interface             | Mailpit locally, any provider in production                                                   |
| Tests and CI | Vitest, Supertest, Testing Library, Playwright, GitHub Actions      | Real database in tests; coverage floors; the production build runs in CI                      |
| Hosting      | Vercel (site), Render free web service (API), Supabase (PostgreSQL) | The scheduler runs inside the API, so an external monitor pings it to keep it awake           |

## Numbers

- **[[N]]** automated tests ([[N]] server, [[N]] client) plus an end-to-end browser test and an accessibility pass; server coverage [[N]] % statements
- Load-tested with **200 monitors at 30-second intervals** on the production scheduler tick ([docs/performance.md](docs/performance.md))
- **18** forbidden-address probes against the live deployment, all refused
- Live uptime over [[7]] days, measured by an external pinger: **[[99.x]] %**

## Security

- **SSRF protection**: only http and https, no credentials in URLs, private, loopback, link-local, carrier-grade NAT and metadata ranges refused (including `2130706433`, `0x7f.1` and IPv4-mapped IPv6 forms); DNS is resolved **inside the connection step** and every address checked, so DNS rebinding fails; redirects are followed manually and **every hop is re-checked**; responses are capped at 1 MB. [Review](docs/security.md)
- **Secrets at rest**: request headers and bodies are encrypted with AES-256-GCM; the API never returns a secret header's value; logs redact credentials
- **Sessions**: httpOnly, `SameSite=Lax`, `Secure` cookie; JSON-only API; non-JSON bodies refused on mutating routes
- **Ownership**: every query is scoped to the signed-in user; another user's resource is a 404, never a 403, and every route has a test for it
- **Abuse limits**: global and per-route rate limits, brute-force protection on sign-in, sign-up limits and an account cap on the public deployment
- **Operations**: secrets in the host's environment (never in git), migrations applied automatically at start, nightly encrypted backups and a tested restore

## Run it locally

You need Node 22, Docker and Git.

```bash
git clone https://github.com/logeshchandrasekar/api-monitor.git
cd api-monitor
npm install

npm run db:up                                   # Postgres 17 in Docker on port 5433
cp server/.env.example server/.env              # then fill JWT_SECRET and ENCRYPTION_KEY (see below)
npm run db:migrate -w server                    # create the tables
npm run seed:demo                               # optional: 30 days of demo data, user demo@apimonitor.dev
docker compose --profile mail up -d mailpit     # optional: catches alert emails on http://localhost:8025
npm run dev                                     # API on :4000, site on :5173
```

Make the two secrets with `node -p "require('crypto').randomBytes(48).toString('base64')"` for `JWT_SECRET` and `node -p "require('crypto').randomBytes(32).toString('base64')"` for `ENCRYPTION_KEY`.

To watch an outage happen, start the bundled test target and break it:

```bash
npm run flaky          # a tiny API on http://localhost:4100 (monitor http://localhost:4100/ok locally)
npm run flaky:down     # every request now answers 503
npm run flaky:up       # and back
```

| Command                                      | What it does                                              |
| -------------------------------------------- | --------------------------------------------------------- |
| `npm test`                                   | Server tests (needs `npm run db:up`)                      |
| `npm run test:client`                        | Client tests                                              |
| `npm run e2e`                                | One browser test that walks the whole product             |
| `npm run ci:local`                           | The CI pipeline on a fresh clone of your committed branch |
| `npm run checkpoint:10 -- https://your-site` | Live-site checks (SSRF, cookies, headers)                 |

## Known limitations

- One scheduler instance and one region: checks all come from one place, so "unreachable from there" is not "down everywhere"
- Email is the only alert channel; no password reset by email; no billing (plans are a column)
- A restart pauses checking for the seconds it takes to boot; missed intervals are gaps, not failures
- Runs on free tiers: an external pinger keeps the API awake; if the host restarts or is down, checking pauses, and the first request after that can take about a minute
- Details and the roadmap: [docs/deployment.md](docs/deployment.md)

## Documentation

[Case study](docs/case-study.md) · [Security review](docs/security.md) · [Testing and CI](docs/testing-and-ci.md) · [Performance](docs/performance.md) · [Accessibility](docs/accessibility.md) · [Deployment runbook](docs/deployment.md)

Built by [Logesh Chandrasekar](https://github.com/logeshchandrasekar).
